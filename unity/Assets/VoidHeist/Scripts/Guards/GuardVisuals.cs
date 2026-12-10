using UnityEngine;

namespace VoidHeist
{
    /// <summary>
    /// What the player reads from a guard: a view cone on the floor, an upward cone while looking at the ceiling,
    /// and a meter above the head that fills with suspicion (white, yellow, orange, then red for an alarm).
    /// </summary>
    [RequireComponent(typeof(GuardAI))]
    public class GuardVisuals : MonoBehaviour
    {
        [SerializeField] Material coneMaterial;
        [SerializeField] Material meterMaterial;
        [SerializeField] float meterHeight = 2.6f;

        static readonly int BaseColor = Shader.PropertyToID("_BaseColor");
        static readonly Color Calm = new Color(1f, 1f, 1f, 0.12f), Curious = new Color(1f, 0.78f, 0.34f, 0.18f),
            Searching = new Color(1f, 0.54f, 0.16f, 0.2f), Alarm = new Color(1f, 0.25f, 0.34f, 0.24f);

        GuardAI guard;
        MeshRenderer fan, upCone, meterBack, meterFill;
        MaterialPropertyBlock block;
        Transform meter, fill;
        Camera cam;

        void Start()
        {
            guard = GetComponent<GuardAI>();
            block = new MaterialPropertyBlock();
            cam = Camera.main;
            fan = MakeMesh("View Cone", FanMesh(guard.SightRange, guard.FieldOfView, 40), coneMaterial, transform, new Vector3(0f, 0.04f, 0f));
            upCone = MakeMesh("Look-up Cone", UpConeMesh(guard.LookUpRange, LevelSpace.CeilingY - 1.7f, 40), coneMaterial, transform, new Vector3(0f, 1.7f, 0f));
            meter = new GameObject("Suspicion Meter").transform;
            meter.SetParent(transform, false);
            meter.localPosition = Vector3.up * meterHeight;
            meterBack = MakeMesh("Back", QuadMesh(), meterMaterial, meter, Vector3.zero);
            meterBack.transform.localScale = new Vector3(0.9f, 0.16f, 1f);
            fill = new GameObject("Fill Pivot").transform;
            fill.SetParent(meter, false);
            fill.localPosition = new Vector3(-0.42f, 0f, -0.01f);
            meterFill = MakeMesh("Fill", QuadMesh(), meterMaterial, fill, new Vector3(0.5f, 0f, 0f));
            meterFill.transform.localScale = new Vector3(1f, 0.1f, 1f);
        }

        void LateUpdate()
        {
            if (guard == null || fan == null) return;
            Color c = guard.CurrentState == GuardAI.State.Alert ? Alarm : guard.CurrentState == GuardAI.State.Search ? Searching :
                guard.CurrentState == GuardAI.State.Suspicious ? Curious : Calm;
            SetColor(fan, c);
            SetColor(upCone, new Color(1f, 0.78f, 0.34f, 0.1f));
            fan.enabled = !guard.LookingUp && !guard.Bracing;
            upCone.enabled = guard.LookingUp;

            float s = Mathf.Clamp01(guard.Suspicion / 100f);
            fill.localScale = new Vector3(Mathf.Max(0.001f, s * 0.84f), 1f, 1f);
            SetColor(meterBack, new Color(0.02f, 0.03f, 0.07f, 0.85f));
            SetColor(meterFill, new Color(c.r, c.g, c.b, 1f));
            if (cam == null) cam = Camera.main;
            if (cam != null) meter.rotation = Quaternion.LookRotation(meter.position - cam.transform.position, cam.transform.up);
        }

        void SetColor(Renderer r, Color c)
        {
            r.GetPropertyBlock(block);
            block.SetColor(BaseColor, c);
            r.SetPropertyBlock(block);
        }

        static MeshRenderer MakeMesh(string name, Mesh mesh, Material mat, Transform parent, Vector3 localPos)
        {
            var go = new GameObject(name);
            go.transform.SetParent(parent, false);
            go.transform.localPosition = localPos;
            go.AddComponent<MeshFilter>().sharedMesh = mesh;
            var r = go.AddComponent<MeshRenderer>();
            r.sharedMaterial = mat;
            r.shadowCastingMode = UnityEngine.Rendering.ShadowCastingMode.Off;
            r.receiveShadows = false;
            return r;
        }

        static Mesh FanMesh(float radius, float fov, int segments)
        {
            var v = new Vector3[segments + 2];
            var t = new int[segments * 3];
            v[0] = Vector3.zero;
            float half = fov * 0.5f * Mathf.Deg2Rad;
            for (int i = 0; i <= segments; i++)
            {
                float a = -half + 2f * half * i / segments;
                v[i + 1] = new Vector3(Mathf.Sin(a), 0f, Mathf.Cos(a)) * radius;
            }
            for (int i = 0; i < segments; i++) { t[i * 3] = 0; t[i * 3 + 1] = i + 1; t[i * 3 + 2] = i + 2; }
            var m = new Mesh { name = "Guard View" };
            m.vertices = v;
            m.triangles = t;
            m.RecalculateNormals();
            m.RecalculateBounds();
            return m;
        }

        static Mesh UpConeMesh(float radius, float height, int segments)
        {
            var v = new Vector3[segments + 2];
            var t = new int[segments * 6];
            v[0] = Vector3.zero;
            for (int i = 0; i <= segments; i++)
            {
                float a = 2f * Mathf.PI * i / segments;
                v[i + 1] = new Vector3(Mathf.Cos(a) * radius, height, Mathf.Sin(a) * radius);
            }
            for (int i = 0; i < segments; i++)
            {
                // both windings, so the cone shows from inside and outside
                t[i * 6] = 0; t[i * 6 + 1] = i + 1; t[i * 6 + 2] = i + 2;
                t[i * 6 + 3] = 0; t[i * 6 + 4] = i + 2; t[i * 6 + 5] = i + 1;
            }
            var m = new Mesh { name = "Guard Look-up" };
            m.vertices = v;
            m.triangles = t;
            m.RecalculateNormals();
            m.RecalculateBounds();
            return m;
        }

        static Mesh QuadMesh()
        {
            var m = new Mesh { name = "Meter Quad" };
            m.vertices = new[] { new Vector3(-0.5f, -0.5f, 0f), new Vector3(0.5f, -0.5f, 0f), new Vector3(-0.5f, 0.5f, 0f), new Vector3(0.5f, 0.5f, 0f) };
            m.triangles = new[] { 0, 2, 1, 2, 3, 1, 0, 1, 2, 2, 1, 3 };
            m.RecalculateNormals();
            m.RecalculateBounds();
            return m;
        }
    }
}
