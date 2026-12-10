using System.Collections.Generic;
using UnityEngine;

namespace VoidHeist
{
    /// <summary>Draws every noise as an expanding ring on its deck, so players can see how far a sound carries.</summary>
    public class NoiseRings : MonoBehaviour
    {
        [SerializeField] Material ringMaterial;
        [SerializeField] float lifetime = 0.7f;
        [SerializeField] int segments = 48;

        class Ring { public LineRenderer line; public float age, radius; public Vector3 center; }
        readonly List<Ring> rings = new List<Ring>();

        void OnEnable() => NoiseSystem.Heard += Spawn;
        void OnDisable() => NoiseSystem.Heard -= Spawn;

        void Spawn(NoiseEvent n)
        {
            Ring ring = rings.Find(r => r.age >= lifetime);
            if (ring == null)
            {
                var go = new GameObject("Noise Ring");
                go.transform.SetParent(transform, false);
                var lr = go.AddComponent<LineRenderer>();
                lr.loop = true;
                lr.useWorldSpace = true;
                lr.positionCount = segments;
                lr.widthMultiplier = 0.06f;
                lr.sharedMaterial = ringMaterial;
                lr.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
                ring = new Ring { line = lr };
                rings.Add(ring);
            }
            ring.age = 0f;
            ring.radius = n.radius;
            float y = n.deck == Deck.Floor ? LevelSpace.FloorY + 0.05f : LevelSpace.CeilingY - 0.05f;
            ring.center = new Vector3(n.position.x, y, n.position.z);
            ring.line.enabled = true;
        }

        void Update()
        {
            foreach (var r in rings)
            {
                if (r.age >= lifetime) { r.line.enabled = false; continue; }
                r.age += Time.deltaTime;
                float k = Mathf.Clamp01(r.age / lifetime);
                float radius = Mathf.Lerp(0.3f, r.radius, 1f - (1f - k) * (1f - k));
                for (int i = 0; i < segments; i++)
                {
                    float a = 2f * Mathf.PI * i / segments;
                    r.line.SetPosition(i, r.center + new Vector3(Mathf.Cos(a), 0f, Mathf.Sin(a)) * radius);
                }
                Color c = new Color(0.25f, 0.88f, 0.77f, 1f - k);
                r.line.startColor = c;
                r.line.endColor = c;
            }
        }
    }
}
