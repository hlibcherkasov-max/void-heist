using UnityEngine;

namespace VoidHeist
{
    /// <summary>A loose crate. When gravity flips it falls to the other deck and the crash makes a noise.</summary>
    public class FallingCrate : MonoBehaviour
    {
        [SerializeField] float halfSize = 0.4f;
        [SerializeField] float fallTime = 0.95f;

        Deck deck = Deck.Floor;
        float t = 1f, fromY, toY, spin;

        void Start()
        {
            if (GravityManager.Instance != null) GravityManager.Instance.Flipped += OnFlip;
        }

        void OnDestroy()
        {
            if (GravityManager.Instance != null) GravityManager.Instance.Flipped -= OnFlip;
        }

        void OnFlip(bool gravityUp)
        {
            Deck target = gravityUp ? Deck.Ceiling : Deck.Floor;
            if (target == deck) return;
            deck = target;
            fromY = transform.position.y;
            toY = deck == Deck.Floor ? LevelSpace.FloorY + halfSize : LevelSpace.CeilingY - halfSize;
            t = 0f;
            spin = Random.Range(-180f, 180f);
        }

        void Update()
        {
            if (t >= 1f) return;
            t = Mathf.Min(1f, t + Time.deltaTime / fallTime);
            Vector3 p = transform.position;
            p.y = Mathf.Lerp(fromY, toY, t * t);
            transform.position = p;
            transform.Rotate(0f, spin * Time.deltaTime, 0f, Space.World);
            if (t >= 1f) NoiseSystem.Emit(transform.position, deck, 8f, 30f);
        }
    }
}
