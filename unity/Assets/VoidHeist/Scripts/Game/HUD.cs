using TMPro;
using UnityEngine;

namespace VoidHeist
{
    /// <summary>
    /// Builds a simple screen-space HUD at runtime (uGUI + TextMeshPro): objective, detection, alarm,
    /// gravity-flip countdown, crew cooldowns, toasts, and the end-of-heist message.
    /// </summary>
    public class HUD : MonoBehaviour
    {
        [SerializeField] Vector2 referenceResolution = new Vector2(1920f, 1080f);

        TextMeshProUGUI status, flip, crew, toast, end;
        float toastTime;
        PlayerController player;
        CrewAbilities abilities;

        static readonly Color Orange = new Color(1f, 0.54f, 0.16f);

        void Awake()
        {
            var canvas = gameObject.AddComponent<Canvas>();
            canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            canvas.sortingOrder = 10;
            var scaler = gameObject.AddComponent<UnityEngine.UI.CanvasScaler>();
            scaler.uiScaleMode = UnityEngine.UI.CanvasScaler.ScaleMode.ScaleWithScreenSize;
            scaler.referenceResolution = referenceResolution;
            scaler.matchWidthOrHeight = 0.5f;

            status = MakeText("Status", new Vector2(0f, 1f), new Vector2(40f, -36f), new Vector2(700f, 300f), 34f, TextAlignmentOptions.TopLeft);
            flip = MakeText("Gravity Flip", new Vector2(0.5f, 1f), new Vector2(0f, -36f), new Vector2(500f, 120f), 44f, TextAlignmentOptions.Top);
            crew = MakeText("Crew", new Vector2(1f, 0f), new Vector2(-40f, 40f), new Vector2(700f, 200f), 32f, TextAlignmentOptions.BottomRight);
            toast = MakeText("Toast", new Vector2(0.5f, 0f), new Vector2(0f, 160f), new Vector2(1200f, 120f), 36f, TextAlignmentOptions.Bottom);
            end = MakeText("End", new Vector2(0.5f, 0.5f), Vector2.zero, new Vector2(1400f, 400f), 64f, TextAlignmentOptions.Center);
        }

        void OnEnable() => GameEvents.Toast += ShowToast;
        void OnDisable() => GameEvents.Toast -= ShowToast;

        void Start()
        {
            player = FindFirstObjectByType<PlayerController>();
            if (player != null) abilities = player.GetComponent<CrewAbilities>();
        }

        void ShowToast(string message, float seconds)
        {
            if (toast == null) return;
            toast.text = message;
            toastTime = seconds;
        }

        void Update()
        {
            var gm = GameManager.Instance;
            var gravity = GravityManager.Instance;

            float suspicion = 0f;
            bool alert = false;
            foreach (var g in GuardAI.All)
            {
                suspicion = Mathf.Max(suspicion, g.Suspicion);
                alert |= g.CurrentState == GuardAI.State.Alert;
            }
            string level = alert ? "<color=#ff4057>CRITICAL</color>" : suspicion < 25f ? "<color=#58f29a>LOW</color>" : suspicion < 60f ? "<color=#ffc857>MEDIUM</color>" : "<color=#ff8a2a>HIGH</color>";
            string objective = gm != null && gm.HasShard ? "ESCAPE TO THE DOCKS" : "STEAL THE REALITY SHARD";
            string deck = player != null ? (player.CurrentDeck == Deck.Ceiling ? "CEILING" : "FLOOR") : "";
            string voidLine = VoidWall.Instance != null && VoidWall.Instance.Active && player != null
                ? $"\n<color=#a46bff>VOID {Mathf.Max(0f, VoidWall.Instance.BackZ - player.transform.position.z):0} M BEHIND</color>" : "";
            string anchor = player != null && player.Anchored ? $"\n<color=#a46bff>ANCHORED {player.AnchorTimeLeft:0.0} S</color>" : "";
            status.text = $"<color=#ff8a2a>{objective}</color>\nDETECTION: {level} [{suspicion:0}%]\nALERT: {(gm != null && gm.AlarmActive ? "<color=#ff4057>ON</color>" : "<color=#58f29a>OFF</color>")}\nDECK: {deck}{anchor}{voidLine}";

            if (gravity != null)
            {
                bool warn = gravity.TimeLeft <= 3f;
                flip.text = $"<size=60%>GRAVITY FLIP</size>\n{Mathf.CeilToInt(gravity.TimeLeft)}";
                flip.color = warn ? Orange : Color.white;
            }

            if (abilities != null)
            {
                crew.text = $"{Line("PHASE · SABLE", "1", abilities.PhaseCooldownLeft)}\n{Line("ECHO · TAMSIN", "2", abilities.EchoCooldownLeft)}\n{Line("BUBBLE · NILL", "3", abilities.BubbleCooldownLeft)}";
            }

            if (toastTime > 0f) { toastTime -= Time.deltaTime; if (toastTime <= 0f) toast.text = ""; }

            if (gm != null && gm.State != GameManager.Outcome.Playing)
            {
                int m = Mathf.FloorToInt(gm.ElapsedTime / 60f), s = Mathf.FloorToInt(gm.ElapsedTime % 60f);
                string title = gm.State == GameManager.Outcome.Won ? "<color=#58f29a>YOU GOT AWAY WITH THE SHARD</color>"
                    : gm.LoseReason == "void" ? "<color=#a46bff>THE VOID SWALLOWED YOU</color>" : "<color=#ff4057>A GUARD CAUGHT YOU</color>";
                end.text = $"{title}\n<size=50%>Time {m}:{s:00} · Alarms {gm.Alarms}\nPress R to play again</size>";
            }
            else end.text = "";
        }

        static string Line(string name, string key, float cooldown)
        {
            return cooldown > 0f ? $"<color=#7a8aa0>{name} [{key}]  {cooldown:0.0}s</color>" : $"<color=#3fd8ff>{name} [{key}]</color>  READY";
        }

        TextMeshProUGUI MakeText(string name, Vector2 anchor, Vector2 position, Vector2 size, float fontSize, TextAlignmentOptions align)
        {
            var go = new GameObject(name, typeof(RectTransform));
            go.transform.SetParent(transform, false);
            var rt = (RectTransform)go.transform;
            rt.anchorMin = anchor;
            rt.anchorMax = anchor;
            rt.pivot = anchor;
            rt.anchoredPosition = position;
            rt.sizeDelta = size;
            var t = go.AddComponent<TextMeshProUGUI>();
            if (t.font == null && Resources.Load<TMP_Settings>("TMP Settings") != null && TMP_Settings.defaultFontAsset != null) t.font = TMP_Settings.defaultFontAsset;
            t.fontSize = fontSize;
            t.alignment = align;
            t.color = Color.white;
            t.raycastTarget = false;
            t.outlineWidth = 0.15f;
            t.outlineColor = new Color32(4, 6, 13, 255);
            return t;
        }
    }
}
