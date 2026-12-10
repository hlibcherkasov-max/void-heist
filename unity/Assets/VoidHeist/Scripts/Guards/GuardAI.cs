using System.Collections.Generic;
using UnityEngine;
using UnityEngine.AI;

namespace VoidHeist
{
    /// <summary>
    /// A vault guard on mag-boots: always on the floor, unaffected by gravity flips (they brace for a second instead).
    /// Suspicion fills from 0 to 100 while they can see or hear something:
    /// Patrol → Suspicious (18) → Search (50) → Alert (100, raises the alarm and chases).
    /// They only see the ceiling deck while looking up, which they do every 7–13 seconds or after a noise from above.
    /// </summary>
    [RequireComponent(typeof(NavMeshAgent))]
    public class GuardAI : MonoBehaviour
    {
        public enum State { Patrol, Suspicious, Search, Alert }

        /// <summary>Every active guard.</summary>
        public static readonly List<GuardAI> All = new List<GuardAI>();

        [Header("Route")]
        public Transform[] waypoints;
        [SerializeField] float pauseAtWaypoint = 1.6f;

        [Header("Speed")]
        [SerializeField] float patrolSpeed = 1.7f;
        [SerializeField] float searchSpeed = 2.7f;
        [SerializeField] float chaseSpeed = 4f;
        [SerializeField] float turnSpeed = 300f;

        [Header("Senses")]
        [SerializeField] float sightRange = 11.5f;
        [SerializeField] float fieldOfView = 100f;
        [SerializeField] float lookUpRange = 8.5f;
        [SerializeField] float eyeHeight = 1.7f;
        [SerializeField] float catchDistance = 1.05f;
        [SerializeField, Tooltip("Multiplier on how fast this guard notices the player, for easy or training guards.")] float sharpness = 1f;

        public State CurrentState { get; private set; } = State.Patrol;
        /// <summary>0–100. The eye above the guard shows this.</summary>
        public float Suspicion { get; private set; }
        public bool LookingUp => lookUp > 0f;
        public bool Bracing => brace > 0f;
        public float SightRange => sightRange;
        public float FieldOfView => fieldOfView;
        public float LookUpRange => lookUpRange;

        NavMeshAgent agent;
        PlayerController player;
        Vector3 lastKnown;
        bool hasLastKnown;
        Deck lastDeck;
        Vector3 currentDestination;
        int waypoint;
        float pause, look, lookUp, lookUpTimer, brace, lost, repath, baseYaw;
        bool sawPlayer;
        static readonly RaycastHit[] hits = new RaycastHit[16];

        void Awake()
        {
            agent = GetComponent<NavMeshAgent>();
            agent.updateRotation = false;
            agent.enabled = false; // turned on in Start, once the vault's NavMesh exists
        }

        void OnEnable()
        {
            All.Add(this);
            NoiseSystem.Heard += OnNoise;
            if (GravityManager.Instance != null) GravityManager.Instance.Flipped += OnFlip;
        }

        void OnDisable()
        {
            All.Remove(this);
            NoiseSystem.Heard -= OnNoise;
            if (GravityManager.Instance != null) GravityManager.Instance.Flipped -= OnFlip;
        }

        void Start()
        {
            player = FindFirstObjectByType<PlayerController>();
            if (GravityManager.Instance != null) { GravityManager.Instance.Flipped -= OnFlip; GravityManager.Instance.Flipped += OnFlip; }
            agent.enabled = true;
            if (NavMesh.SamplePosition(transform.position, out NavMeshHit hit, 2f, NavMesh.AllAreas)) agent.Warp(hit.position);
            lookUpTimer = Random.Range(5f, 11f);
            baseYaw = transform.eulerAngles.y;
        }

        void OnFlip(bool gravityUp) => brace = 1.2f;

        void OnNoise(NoiseEvent n)
        {
            if (!isActiveAndEnabled || CurrentState == State.Alert) return;
            Vector3 d = n.position - transform.position;
            d.y = 0f;
            float dist = d.magnitude;
            if (dist > n.radius) return;
            Suspicion = Mathf.Max(Suspicion, Mathf.Min(90f, Suspicion + n.strength * (1f - 0.5f * dist / n.radius)));
            SetLastKnown(n.position, n.deck);
            if (n.deck == Deck.Ceiling) lookUp = Mathf.Max(lookUp, 2.5f);
        }

        /// <summary>Another guard's alarm: come and look where the thief was seen.</summary>
        public void Alerted(Vector3 position, Deck deck)
        {
            if (CurrentState == State.Alert) return;
            Suspicion = Mathf.Max(Suspicion, 55f);
            SetLastKnown(position, deck);
            SetState(State.Search);
        }

        void SetLastKnown(Vector3 p, Deck deck)
        {
            lastKnown = p;
            lastDeck = deck;
            hasLastKnown = true;
        }

        void Update()
        {
            if (!agent.enabled || !agent.isOnNavMesh) return;
            float dt = Time.deltaTime;

            if (brace > 0f)
            {
                brace -= dt;
                agent.isStopped = true;
                return;
            }

            if (CurrentState != State.Alert)
            {
                lookUpTimer -= dt;
                if (lookUpTimer <= 0f && lookUp <= 0f) { lookUp = 2.2f; lookUpTimer = Random.Range(7f, 13f); }
            }
            if (lookUp > 0f) lookUp -= dt;

            Sense(dt);

            switch (CurrentState)
            {
                case State.Patrol: UpdatePatrol(dt); break;
                case State.Suspicious: UpdateSuspicious(dt); break;
                case State.Search: UpdateSearch(dt); break;
                case State.Alert: UpdateAlert(dt); break;
            }

            // Face the way we're walking unless a state is turning us on purpose.
            if (!agent.isStopped && agent.velocity.sqrMagnitude > 0.05f) TurnTowards(agent.velocity, dt);
        }

        void Sense(float dt)
        {
            float gain = 0f, cap = 0f;
            bool haveSource = false;
            sawPlayer = false;
            if (player != null && !player.Falling)
            {
                float r = SenseRate(player.transform.position, player.CurrentDeck, true) * sharpness;
                if (r > 0f)
                {
                    gain = r; cap = 100f; sawPlayer = true; haveSource = true;
                    SetLastKnown(player.transform.position, player.CurrentDeck);
                }
            }
            foreach (var s in Stimulus.Active)
            {
                if (Suspicion >= s.cap) continue;
                float r = SenseRate(s.transform.position, s.deck, false) * s.rate;
                if (r <= 0f) continue;
                gain += r;
                cap = Mathf.Max(cap, s.cap);
                if (!haveSource) { SetLastKnown(s.transform.position, s.deck); haveSource = true; }
            }
            if (gain > 0f) Suspicion = Mathf.Max(Suspicion, Mathf.Min(cap, Suspicion + gain * dt));
            else if (CurrentState != State.Alert) Suspicion = Mathf.Max(0f, Suspicion - (CurrentState == State.Search ? 3f : 9f) * dt);
        }

        /// <summary>Suspicion per second from seeing something at this spot, or 0 if it can't be seen.</summary>
        float SenseRate(Vector3 target, Deck deck, bool isPlayer)
        {
            Vector3 flat = target - transform.position;
            flat.y = 0f;
            float d = flat.magnitude;
            float lit = LitZone.IsLit(target, deck) ? 1.5f : 1f;
            float run = isPlayer && player.Running ? 1.35f : 1f;
            Vector3 eye = transform.position + Vector3.up * eyeHeight;
            if (deck == Deck.Floor)
            {
                if (d < 2.2f) return 80f; // too close not to feel someone there
                if (LookingUp && CurrentState != State.Alert) return 0f;
                if (d > sightRange) return 0f;
                if (Vector3.Angle(transform.forward, flat) > fieldOfView * 0.5f) return 0f;
                if (!LineOfSight(eye, target, isPlayer)) return 0f;
                return 20f * (1f + (sightRange - d) / sightRange * 1.6f) * lit * run;
            }
            if (!LookingUp || d > lookUpRange) return 0f;
            if (!LineOfSight(eye, target, isPlayer)) return 0f;
            return 26f * (1f + (lookUpRange - d) / lookUpRange * 1.2f) * lit * run;
        }

        bool LineOfSight(Vector3 from, Vector3 to, bool isPlayer)
        {
            Vector3 dir = to - from;
            float dist = dir.magnitude;
            if (dist < 0.01f) return true;
            int n = Physics.RaycastNonAlloc(from, dir / dist, hits, dist, ~0, QueryTriggerInteraction.Ignore);
            for (int i = 0; i < n; i++)
            {
                var c = hits[i].collider;
                if (isPlayer && player != null && c == player.Controller) continue;
                if (c.GetComponentInParent<SeeThrough>() != null) continue;
                if (c.GetComponentInParent<GuardAI>() != null) continue;
                return false;
            }
            return true;
        }

        void UpdatePatrol(float dt)
        {
            if (Suspicion >= 18f) { SetState(State.Suspicious); return; }
            if (waypoints == null || waypoints.Length == 0) { agent.isStopped = true; return; }
            if (pause > 0f)
            {
                pause -= dt;
                agent.isStopped = true;
                SetYaw(baseYaw + Mathf.Sin(Time.time * 1.7f) * 45f, dt);
                if (pause <= 0f) waypoint = (waypoint + 1) % waypoints.Length;
                return;
            }
            agent.speed = patrolSpeed;
            if (MoveTo(waypoints[waypoint].position)) { pause = pauseAtWaypoint; baseYaw = transform.eulerAngles.y; }
        }

        void UpdateSuspicious(float dt)
        {
            agent.isStopped = true;
            if (hasLastKnown) TurnTowards(lastKnown - transform.position, dt);
            if (Suspicion >= 50f) SetState(State.Search);
            else if (Suspicion < 8f) SetState(State.Patrol);
        }

        void UpdateSearch(float dt)
        {
            if (Suspicion >= 100f) { SetState(State.Alert); return; }
            if (look > 0f)
            {
                look -= dt;
                agent.isStopped = true;
                SetYaw(baseYaw + Mathf.Sin(Time.time * 2.2f) * 63f, dt);
                if (look <= 0f) { Suspicion = Mathf.Min(Suspicion, 12f); SetState(State.Patrol); }
                return;
            }
            agent.speed = searchSpeed;
            if (!hasLastKnown || MoveTo(lastKnown))
            {
                look = 4f;
                baseYaw = transform.eulerAngles.y;
                if (lastDeck == Deck.Ceiling) lookUp = Mathf.Max(lookUp, 2.5f);
            }
        }

        void UpdateAlert(float dt)
        {
            if (sawPlayer) lost = 0f;
            else
            {
                lost += dt;
                if (lost > 10f) { Suspicion = 70f; SetState(State.Search); return; }
            }
            // A thief on the ceiling can't be reached, so stand below and watch.
            if (player != null && player.CurrentDeck == Deck.Ceiling && !player.Falling) lookUp = 0.35f;
            agent.speed = chaseSpeed;
            repath -= dt;
            Vector3 target = sawPlayer && player != null ? player.transform.position : lastKnown;
            if (repath <= 0f) { currentDestination = Vector3.positiveInfinity; repath = 0.5f; }
            if (MoveTo(target) && player != null) TurnTowards(player.transform.position - transform.position, dt);

            if (player != null && player.CurrentDeck == Deck.Floor && !player.Falling)
            {
                Vector3 d = player.transform.position - transform.position;
                d.y = 0f;
                if (d.magnitude < catchDistance && GameManager.Instance != null) GameManager.Instance.Lose("caught");
            }
        }

        /// <summary>Walks toward a point on the floor below the target. Returns true on arrival.</summary>
        bool MoveTo(Vector3 target)
        {
            target.y = LevelSpace.FloorY;
            if ((target - currentDestination).sqrMagnitude > 1.44f || agent.isStopped)
            {
                currentDestination = target;
                agent.isStopped = false;
                agent.SetDestination(target);
            }
            if (agent.pathPending) return false;
            return agent.remainingDistance <= Mathf.Max(0.4f, agent.stoppingDistance);
        }

        void SetState(State s)
        {
            if (CurrentState == s) return;
            CurrentState = s;
            look = 0f;
            pause = 0f;
            currentDestination = Vector3.positiveInfinity;
            if (s == State.Alert)
            {
                lost = 0f;
                GameEvents.RaiseAlarm(this);
            }
        }

        void TurnTowards(Vector3 dir, float dt)
        {
            dir.y = 0f;
            if (dir.sqrMagnitude < 0.0001f) return;
            SetYaw(Mathf.Atan2(dir.x, dir.z) * Mathf.Rad2Deg, dt);
        }

        void SetYaw(float targetYaw, float dt)
        {
            float y = Mathf.MoveTowardsAngle(transform.eulerAngles.y, targetYaw, turnSpeed * dt);
            transform.rotation = Quaternion.Euler(0f, y, 0f);
        }
    }
}
