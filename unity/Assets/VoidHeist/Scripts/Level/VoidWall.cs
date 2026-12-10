using UnityEngine;

namespace VoidHeist
{
    /// <summary>
    /// The void: wakes when the shard is taken and closes in from the back and the sides.
    /// Anyone it touches is gone. It moves faster during an alarm and lurches each time Nill's Bubble is used.
    /// </summary>
    public class VoidWall : MonoBehaviour
    {
        public static VoidWall Instance { get; private set; }

        [SerializeField] Transform back, left, right;
        [SerializeField] float hallHalfWidth = 12f;
        [SerializeField] float hallLength = 60f;
        [SerializeField] float baseSpeed = 1.05f;
        [SerializeField] float sideSpeed = 0.1f;
        [SerializeField] float maxSide = 7f;

        public bool Active { get; private set; }
        public float BackZ { get; private set; }
        public float Side { get; private set; }
        public int Hunger { get; private set; }
        public float SpeedMultiplier { get; set; } = 1f;

        void Awake()
        {
            Instance = this;
            BackZ = hallLength;
            Apply();
        }

        void OnDestroy() { if (Instance == this) Instance = null; }

        void OnEnable() => GameEvents.VoidHungerAdded += AddHunger;
        void OnDisable() => GameEvents.VoidHungerAdded -= AddHunger;

        void AddHunger(int amount)
        {
            if (Active) { BackZ -= 2.5f; Side = Mathf.Min(maxSide, Side + 0.6f); }
            else Hunger += amount;
        }

        /// <summary>Wakes the void, keeping a little room in front of whoever just took the shard.</summary>
        public void Wake(Vector3 shardTakerPosition)
        {
            Active = true;
            BackZ = Mathf.Max(hallLength - Hunger, shardTakerPosition.z + 4.5f);
            Side = Mathf.Min(4f, Hunger * 0.3f);
            SpeedMultiplier = 1f + Hunger * 0.05f;
        }

        public bool Contains(Vector3 p, float margin = 0f)
        {
            if (!Active) return false;
            return p.z > BackZ - margin || Mathf.Abs(p.x) > hallHalfWidth - Side - margin;
        }

        void Update()
        {
            if (!Active) return;
            float alarm = GameManager.Instance != null && GameManager.Instance.AlarmActive ? 1.45f : 1f;
            BackZ -= baseSpeed * SpeedMultiplier * alarm * Time.deltaTime;
            Side = Mathf.Min(maxSide, Side + sideSpeed * SpeedMultiplier * alarm * Time.deltaTime);
            Apply();
        }

        void Apply()
        {
            float depth = Mathf.Max(0.01f, hallLength - BackZ + 1f);
            if (back != null)
            {
                back.gameObject.SetActive(Active);
                back.position = new Vector3(0f, LevelSpace.CeilingY * 0.5f, BackZ + depth * 0.5f);
                back.localScale = new Vector3(hallHalfWidth * 2f + 2f, LevelSpace.CeilingY + 2f, depth);
            }
            foreach (var (side, sign) in new[] { (left, -1f), (right, 1f) })
            {
                if (side == null) continue;
                side.gameObject.SetActive(Active && Side > 0.02f);
                float w = Mathf.Max(0.01f, Side + 1f);
                side.position = new Vector3(sign * (hallHalfWidth - Side + w * 0.5f), LevelSpace.CeilingY * 0.5f, hallLength * 0.5f);
                side.localScale = new Vector3(w, LevelSpace.CeilingY + 2f, hallLength + 2f);
            }
        }
    }
}
