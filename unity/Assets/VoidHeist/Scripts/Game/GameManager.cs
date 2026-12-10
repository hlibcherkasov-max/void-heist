using System.Collections.Generic;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace VoidHeist
{
    /// <summary>
    /// Runs one heist: alarms, the shard, winning and losing, and restarting (R, or Start on a gamepad).
    /// </summary>
    public class GameManager : MonoBehaviour
    {
        public static GameManager Instance { get; private set; }

        public enum Outcome { Playing, Won, Lost }

        [SerializeField] float alarmSeconds = 12f;
        [SerializeField] float alertRadius = 16f;
        [SerializeField] float flipIntervalAfterShard = 20f;

        public Outcome State { get; private set; } = Outcome.Playing;
        public string LoseReason { get; private set; }
        public bool AlarmActive => alarmTimer > 0f;
        public int Alarms { get; private set; }
        public float ElapsedTime { get; private set; }
        public bool HasShard { get; private set; }

        float alarmTimer;
        PlayerController player;
        HeistInput input;

        void Awake() => Instance = this;
        void OnDestroy() { if (Instance == this) Instance = null; }

        void OnEnable()
        {
            GameEvents.AlarmRaised += OnAlarm;
            GameEvents.ShardTaken += OnShard;
        }

        void OnDisable()
        {
            GameEvents.AlarmRaised -= OnAlarm;
            GameEvents.ShardTaken -= OnShard;
        }

        void Start()
        {
            player = FindFirstObjectByType<PlayerController>();
            if (player != null) input = player.GetComponent<HeistInput>();
            GameEvents.ShowToast("Sneak to the vault at the far end and steal the shard.", 4f);
        }

        void Update()
        {
            if (State == Outcome.Playing) ElapsedTime += Time.deltaTime;
            if (alarmTimer > 0f) alarmTimer -= Time.deltaTime;
            foreach (var g in GuardAI.All)
                if (g.CurrentState == GuardAI.State.Alert) alarmTimer = Mathf.Max(alarmTimer, 2f);

            if (player != null && VoidWall.Instance != null && VoidWall.Instance.Contains(player.transform.position, 0.3f)) Lose("void");
            // Guards the void reaches are swallowed too.
            for (int i = GuardAI.All.Count - 1; i >= 0; i--)
                if (VoidWall.Instance != null && VoidWall.Instance.Contains(GuardAI.All[i].transform.position, 0.3f)) GuardAI.All[i].gameObject.SetActive(false);

            if (input != null && input.Restart) SceneManager.LoadScene(SceneManager.GetActiveScene().buildIndex);
        }

        void OnAlarm(GuardAI raisedBy)
        {
            Alarms++;
            alarmTimer = alarmSeconds;
            if (VoidWall.Instance != null && !VoidWall.Instance.Active) GameEvents.AddVoidHunger(3);
            GameEvents.ShowToast(HasShard ? "Spotted! Run and break line of sight." : "Spotted! The alarm feeds the void. Break line of sight to lose them.", 3f);
            if (player == null) return;
            foreach (var g in GuardAI.All)
            {
                if (g == raisedBy) continue;
                if ((g.transform.position - raisedBy.transform.position).magnitude < alertRadius) g.Alerted(player.transform.position, player.CurrentDeck);
            }
        }

        void OnShard()
        {
            HasShard = true;
            if (GravityManager.Instance != null) GravityManager.Instance.SetInterval(flipIntervalAfterShard);
            if (VoidWall.Instance != null && player != null) VoidWall.Instance.Wake(player.transform.position);
            GameEvents.ShowToast("Shard stolen! The void is awake and gravity now flips every 20 s. Run!", 4f);
        }

        public void Win()
        {
            if (State != Outcome.Playing) return;
            State = Outcome.Won;
            Freeze();
        }

        public void Lose(string reason)
        {
            if (State != Outcome.Playing) return;
            State = Outcome.Lost;
            LoseReason = reason;
            Freeze();
        }

        void Freeze()
        {
            if (player != null) player.enabled = false;
            foreach (var g in new List<GuardAI>(GuardAI.All)) g.enabled = false;
            if (GravityManager.Instance != null) GravityManager.Instance.Paused = true;
            if (VoidWall.Instance != null) VoidWall.Instance.enabled = false;
        }
    }
}
