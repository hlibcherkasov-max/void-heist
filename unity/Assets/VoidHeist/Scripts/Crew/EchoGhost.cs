using System.Collections.Generic;
using UnityEngine;

namespace VoidHeist
{
    /// <summary>Tamsin's ghost: replays a recorded stretch of the player's movement, then lingers and fades.</summary>
    [RequireComponent(typeof(Stimulus))]
    public class EchoGhost : MonoBehaviour
    {
        const float LingerSeconds = 1.5f;

        readonly List<PlayerController.Sample> samples = new List<PlayerController.Sample>();
        Stimulus stimulus;
        Transform pivot;
        float startTime, duration, t0, noiseTimer;
        int index;

        public void Play(IReadOnlyList<PlayerController.Sample> history, float seconds)
        {
            float from = Time.time - seconds;
            samples.Clear();
            foreach (var s in history) if (s.time >= from) samples.Add(s);
            if (samples.Count < 2) { Destroy(gameObject); return; }
            stimulus = GetComponent<Stimulus>();
            pivot = transform.Find("Pivot");
            startTime = Time.time;
            t0 = samples[0].time;
            duration = samples[samples.Count - 1].time - t0;
            index = 0;
            Apply(samples[0], samples[0], 0f);
        }

        void Update()
        {
            if (samples.Count < 2) return;
            float elapsed = Time.time - startTime;
            float t = t0 + Mathf.Min(elapsed, duration);
            while (index < samples.Count - 2 && samples[index + 1].time <= t) index++;
            var a = samples[index];
            var b = samples[Mathf.Min(index + 1, samples.Count - 1)];
            float f = b.time > a.time ? Mathf.Clamp01((t - a.time) / (b.time - a.time)) : 0f;
            Apply(a, b, f);

            // The copy is exact: if you ran during the recording, the ghost's steps are loud too.
            if (elapsed < duration && a.running)
            {
                noiseTimer -= Time.deltaTime;
                if (noiseTimer <= 0f)
                {
                    NoiseSystem.Emit(transform.position - LevelSpace.Up(stimulus.deck) * LevelSpace.BodyHalfHeight, stimulus.deck, 6.5f, 11f);
                    noiseTimer = 0.4f;
                }
            }
            if (elapsed > duration + LingerSeconds) Destroy(gameObject);
        }

        void Apply(PlayerController.Sample a, PlayerController.Sample b, float f)
        {
            transform.position = Vector3.Lerp(a.position, b.position, f);
            transform.rotation = Quaternion.Euler(0f, Mathf.LerpAngle(a.yaw, b.yaw, f), 0f);
            float roll = Mathf.Lerp(a.roll, b.roll, f);
            if (pivot != null) pivot.localRotation = Quaternion.Euler(0f, 0f, roll);
            stimulus.deck = roll > 90f ? Deck.Ceiling : Deck.Floor;
        }
    }
}
