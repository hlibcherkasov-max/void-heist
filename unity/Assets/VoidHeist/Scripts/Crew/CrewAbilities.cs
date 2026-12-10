using System;
using UnityEngine;

namespace VoidHeist
{
    /// <summary>
    /// The crew's three abilities.
    /// Phase (Sable): blink up to 4.5 m, straight through glass, cables and laser grids, leaving an afterimage guards can notice.
    /// Echo (Tamsin): a ghost replays your last 3 seconds; guards investigate it instead of you.
    /// Bubble (Nill): ignore gravity flips for 6 seconds; makes the void hungrier.
    /// </summary>
    [RequireComponent(typeof(PlayerController))]
    public class CrewAbilities : MonoBehaviour
    {
        [Header("Phase · Sable")]
        [SerializeField] float phaseDistance = 4.5f;
        [SerializeField] float phaseMaxThrough = 6f;
        [SerializeField] float phaseCooldown = 5f;
        [SerializeField] Material afterimageMaterial;

        [Header("Echo · Tamsin")]
        [SerializeField] float echoCooldown = 9f;
        [SerializeField] float echoSeconds = 3f;
        [SerializeField] Material ghostMaterial;

        [Header("Bubble · Nill")]
        [SerializeField] float bubbleCooldown = 14f;
        [SerializeField] float bubbleSeconds = 6f;
        [SerializeField] GameObject bubbleVisual;

        PlayerController player;
        HeistInput input;
        readonly Collider[] overlaps = new Collider[16];

        public float PhaseCooldownLeft { get; private set; }
        public float EchoCooldownLeft { get; private set; }
        public float BubbleCooldownLeft { get; private set; }
        public float PhaseCooldown => phaseCooldown;
        public float EchoCooldown => echoCooldown;
        public float BubbleCooldown => bubbleCooldown;

        public event Action<string> AbilityUsed;

        void Awake()
        {
            player = GetComponent<PlayerController>();
            input = GetComponent<HeistInput>();
            if (bubbleVisual != null) bubbleVisual.SetActive(false);
        }

        void Update()
        {
            float dt = Time.deltaTime;
            PhaseCooldownLeft = Mathf.Max(0f, PhaseCooldownLeft - dt);
            EchoCooldownLeft = Mathf.Max(0f, EchoCooldownLeft - dt);
            BubbleCooldownLeft = Mathf.Max(0f, BubbleCooldownLeft - dt);
            if (bubbleVisual != null) bubbleVisual.SetActive(player.Anchored);
            if (input == null) return;
            if (input.Phase) TryPhase();
            if (input.Echo) TryEcho();
            if (input.Bubble) TryBubble();
        }

        public bool TryPhase()
        {
            if (PhaseCooldownLeft > 0f || player.Falling) return false;
            Vector3 dir = player.Moving ? player.MoveDirection : player.Facing;
            Vector3 start = transform.position;
            Vector3 best = start;
            bool found = false;
            for (float t = 0.25f; t <= phaseMaxThrough + 0.01f; t += 0.25f)
            {
                Vector3 p = start + dir * t;
                if (VoidWall.Instance != null && VoidWall.Instance.Contains(p, 0.8f)) break;
                Collider blocker = FirstBlocker(p, out bool passable);
                if (blocker != null && !passable) break;
                if (blocker == null)
                {
                    best = p;
                    found = true;
                    if (t >= phaseDistance) break;
                }
            }
            if (!found || (best - start).sqrMagnitude < 0.36f)
            {
                GameEvents.ShowToast("No room to phase that way", 1.5f);
                return false;
            }

            SpawnCopy(afterimageMaterial, 2.5f, 60f, 1.2f, null);
            NoiseSystem.Emit(player.Feet, player.CurrentDeck, 4f, 10f);
            player.TeleportTo(best);
            PhaseCooldownLeft = phaseCooldown;
            AbilityUsed?.Invoke("phase");
            return true;
        }

        public bool TryEcho()
        {
            if (EchoCooldownLeft > 0f || player.History.Count < 2) return false;
            var copy = SpawnCopy(ghostMaterial, 0f, 75f, 1.1f, typeof(EchoGhost));
            var ghost = copy.GetComponent<EchoGhost>();
            ghost.Play(player.History, echoSeconds);
            EchoCooldownLeft = echoCooldown;
            AbilityUsed?.Invoke("echo");
            return true;
        }

        public bool TryBubble()
        {
            if (BubbleCooldownLeft > 0f || player.Falling) return false;
            player.Anchor(bubbleSeconds);
            GameEvents.AddVoidHunger(2);
            GameEvents.ShowToast("Nill holds you in place. The void grows hungrier.", 2.4f);
            BubbleCooldownLeft = bubbleCooldown;
            AbilityUsed?.Invoke("bubble");
            return true;
        }

        // Is there anything at this spot? Reports whether everything there can be phased through.
        Collider FirstBlocker(Vector3 center, out bool passable)
        {
            float r = player.Controller.radius;
            Vector3 half = Vector3.up * (LevelSpace.BodyHalfHeight - r);
            int n = Physics.OverlapCapsuleNonAlloc(center + half, center - half, r, overlaps, ~0, QueryTriggerInteraction.Ignore);
            Collider first = null;
            passable = true;
            for (int i = 0; i < n; i++)
            {
                var c = overlaps[i];
                if (c == player.Controller) continue;
                if (first == null) first = c;
                if (c.GetComponentInParent<Phaseable>() == null) { passable = false; return c; }
            }
            return first;
        }

        // A see-through copy of the player's model: Sable's afterimage or Tamsin's ghost.
        GameObject SpawnCopy(Material mat, float lifetime, float cap, float rate, Type extra)
        {
            var go = new GameObject(lifetime > 0f ? "Afterimage" : "Echo Ghost");
            go.transform.SetPositionAndRotation(transform.position, transform.rotation);
            if (player.Pivot != null)
            {
                var model = Instantiate(player.Pivot.gameObject, go.transform);
                model.transform.localPosition = Vector3.zero;
                model.transform.localRotation = player.Pivot.localRotation;
                model.name = "Pivot";
                foreach (var col in model.GetComponentsInChildren<Collider>()) Destroy(col);
                if (mat != null)
                {
                    foreach (var rend in model.GetComponentsInChildren<Renderer>())
                    {
                        var mats = new Material[rend.sharedMaterials.Length];
                        for (int i = 0; i < mats.Length; i++) mats[i] = mat;
                        rend.sharedMaterials = mats;
                    }
                }
            }
            var stim = go.AddComponent<Stimulus>();
            stim.cap = cap;
            stim.rate = rate;
            stim.deck = player.CurrentDeck;
            if (extra != null) go.AddComponent(extra);
            if (lifetime > 0f) Destroy(go, lifetime);
            return go;
        }
    }
}
