using UnityEngine;

namespace VoidHeist
{
    /// <summary>
    /// A laser tripwire across a lane on the floor deck, from x0 to x1 at this object's z.
    /// Walking through it makes a loud noise that calls nearby guards. Phase jumps over it silently.
    /// </summary>
    public class Tripwire : MonoBehaviour
    {
        [SerializeField] float x0 = -12f, x1 = -7f;
        [SerializeField] Renderer[] beams;
        [SerializeField] float rearmSeconds = 2f;

        PlayerController player;
        float lastZ, lastTripped = -99f;
        MaterialPropertyBlock block;

        void Start()
        {
            player = FindFirstObjectByType<PlayerController>();
            if (player != null) lastZ = player.transform.position.z;
            block = new MaterialPropertyBlock();
        }

        void Update()
        {
            if (player == null) return;
            float z = player.transform.position.z, wireZ = transform.position.z, x = player.transform.position.x;
            bool crossed = (lastZ < wireZ) != (z < wireZ);
            // Phase moves several metres in one frame; only a walking step counts as touching the beam.
            bool walked = Mathf.Abs(z - lastZ) < 1f;
            if (crossed && walked && player.CurrentDeck == Deck.Floor && !player.Falling && x > x0 && x < x1 && Time.time - lastTripped > rearmSeconds)
            {
                lastTripped = Time.time;
                NoiseSystem.Emit(player.Feet, Deck.Floor, 14f, 60f);
                GameEvents.ShowToast("Tripwire! Nearby guards heard that.", 2.2f);
            }
            lastZ = z;
            bool flash = Time.time - lastTripped < 0.35f;
            foreach (var b in beams)
            {
                if (b == null) continue;
                b.GetPropertyBlock(block);
                Color c = flash ? Color.white : new Color(1f, 0.54f, 0.16f);
                block.SetColor("_BaseColor", c);
                block.SetColor("_EmissionColor", c * 3f);
                b.SetPropertyBlock(block);
            }
        }
    }
}
