using UnityEngine;

namespace VoidHeist
{
    /// <summary>The reality shard in its containment core. Reach it on the floor deck to take it.</summary>
    public class Shard : MonoBehaviour
    {
        [SerializeField] float pickupRadius = 1.75f;
        [SerializeField] float spin = 100f;
        [SerializeField] Light coreLight;

        PlayerController player;
        Vector3 home;
        public bool Taken { get; private set; }

        void Start()
        {
            player = FindFirstObjectByType<PlayerController>();
            home = transform.position;
        }

        void Update()
        {
            transform.Rotate(0f, spin * Time.deltaTime, 0f, Space.World);
            if (Taken)
            {
                // Float above the thief's head, on whichever side "up" is for her.
                Vector3 up = Quaternion.AngleAxis(player.Roll, player.transform.forward) * Vector3.up;
                transform.position = player.transform.position + up * 1.4f;
                return;
            }
            transform.position = home + Vector3.up * Mathf.Sin(Time.time * 2f) * 0.12f;
            if (player == null || player.CurrentDeck != Deck.Floor || player.Falling) return;
            Vector3 d = player.transform.position - home;
            d.y = 0f;
            if (d.magnitude < pickupRadius) Take();
        }

        void Take()
        {
            Taken = true;
            transform.localScale *= 0.55f;
            if (coreLight != null) coreLight.color = new Color(1f, 0.2f, 0.28f);
            GameEvents.TakeShard();
        }
    }
}
