using System.Collections.Generic;
using UnityEngine;

namespace VoidHeist
{
    /// <summary>
    /// Third-person thief who lives on two decks. Gravity pulls toward the floor or the ceiling
    /// (see <see cref="GravityManager"/>); when it flips she falls to the other deck and the model turns over.
    /// The CharacterController's centre is this transform; a child "Pivot" holds the model so it can roll 180°.
    /// </summary>
    [RequireComponent(typeof(CharacterController))]
    public class PlayerController : MonoBehaviour
    {
        public struct Sample
        {
            public float time;
            public Vector3 position;
            public float yaw;
            public float roll;
            public Deck deck;
            public bool running;
            public bool moving;
        }

        [SerializeField] float walkSpeed = 3.3f;
        [SerializeField] float runSpeed = 5.4f;
        [SerializeField] float turnSpeed = 720f;
        [SerializeField] float gravity = 25f;
        [SerializeField, Tooltip("Child that rolls 180° on the ceiling. Its child holds the visible model.")] Transform pivot;
        [SerializeField] Transform cameraTransform;
        [SerializeField] HeistInput input;

        CharacterController controller;
        float fallSpeed;
        float anchorTime;
        float noiseTimer;
        float yaw;
        readonly List<Sample> history = new List<Sample>();

        public Deck CurrentDeck { get; private set; } = Deck.Floor;
        public bool Falling { get; private set; }
        public bool Running { get; private set; }
        public bool Moving { get; private set; }
        public bool Anchored => anchorTime > 0f;
        public float AnchorTimeLeft => anchorTime;
        /// <summary>Visual roll in degrees: 0 on the floor, 180 on the ceiling.</summary>
        public float Roll { get; private set; }
        /// <summary>Last movement direction on the deck plane.</summary>
        public Vector3 MoveDirection { get; private set; } = Vector3.forward;
        public Vector3 Facing => Quaternion.Euler(0f, yaw, 0f) * Vector3.forward;
        public Transform Pivot => pivot;
        public CharacterController Controller => controller;
        /// <summary>The last ~3 seconds of movement, used by Tamsin's Echo.</summary>
        public IReadOnlyList<Sample> History => history;
        /// <summary>Where the feet touch the current deck.</summary>
        public Vector3 Feet => transform.position - LevelSpace.Up(CurrentDeck) * LevelSpace.BodyHalfHeight;

        void Awake()
        {
            controller = GetComponent<CharacterController>();
            if (input == null) input = GetComponent<HeistInput>();
            if (cameraTransform == null && Camera.main != null) cameraTransform = Camera.main.transform;
            yaw = transform.eulerAngles.y;
            transform.rotation = Quaternion.Euler(0f, yaw, 0f);
        }

        /// <summary>Nill's Bubble: ignore gravity flips for a while.</summary>
        public void Anchor(float seconds) => anchorTime = Mathf.Max(anchorTime, seconds);

        /// <summary>Moves instantly, for Sable's Phase.</summary>
        public void TeleportTo(Vector3 position)
        {
            controller.enabled = false;
            transform.position = position;
            controller.enabled = true;
        }

        void Update()
        {
            float dt = Time.deltaTime;
            if (anchorTime > 0f) anchorTime -= dt;

            var gm = GravityManager.Instance;
            Deck pullDeck = gm != null ? gm.GravityDeck : Deck.Floor;
            if (Anchored) pullDeck = CurrentDeck;
            Vector3 pull = -LevelSpace.Up(pullDeck);

            // Walking, relative to the camera. On the ceiling the camera is upside down, so its "right" flips too.
            Vector3 horizontal = Vector3.zero;
            Running = false;
            Moving = false;
            if (!Falling && input != null && cameraTransform != null)
            {
                Vector3 fwd = Vector3.ProjectOnPlane(cameraTransform.forward, Vector3.up).normalized;
                Vector3 right = Vector3.ProjectOnPlane(cameraTransform.right, Vector3.up).normalized;
                Vector3 wish = fwd * input.Move.y + right * input.Move.x;
                if (wish.sqrMagnitude > 1f) wish.Normalize();
                if (wish.sqrMagnitude > 0.0064f)
                {
                    Moving = true;
                    Running = input.Run;
                    horizontal = wish * (Running ? runSpeed : walkSpeed);
                    MoveDirection = wish.normalized;
                    float targetYaw = Mathf.Atan2(wish.x, wish.z) * Mathf.Rad2Deg;
                    yaw = Mathf.MoveTowardsAngle(yaw, targetYaw, turnSpeed * dt);
                }
            }

            fallSpeed = Mathf.Min(fallSpeed + gravity * dt, 30f);
            CollisionFlags flags = controller.Move((horizontal + pull * fallSpeed) * dt);
            bool landed = pull.y < 0f ? (flags & CollisionFlags.Below) != 0 : (flags & CollisionFlags.Above) != 0;
            if (landed)
            {
                if (Falling) NoiseSystem.Emit(transform.position, pullDeck, 3f, 6f);
                fallSpeed = 2f;
                Falling = false;
                CurrentDeck = pullDeck;
            }
            else if (fallSpeed > 6f)
            {
                Falling = true;
            }

            // Turn the model over in step with how far between the decks she is.
            float t = Mathf.InverseLerp(LevelSpace.CenterY(Deck.Floor), LevelSpace.CenterY(Deck.Ceiling), transform.position.y);
            Roll = 180f * Mathf.SmoothStep(0f, 1f, t);
            transform.rotation = Quaternion.Euler(0f, yaw, 0f);
            if (pivot != null) pivot.localRotation = Quaternion.Euler(0f, 0f, Roll);

            if (Running)
            {
                noiseTimer -= dt;
                if (noiseTimer <= 0f)
                {
                    NoiseSystem.Emit(Feet, CurrentDeck, 6.5f, 11f);
                    noiseTimer = 0.4f;
                }
            }

            history.Add(new Sample { time = Time.time, position = transform.position, yaw = yaw, roll = Roll, deck = CurrentDeck, running = Running, moving = Moving });
            while (history.Count > 0 && history[0].time < Time.time - 3.3f) history.RemoveAt(0);
        }
    }
}
