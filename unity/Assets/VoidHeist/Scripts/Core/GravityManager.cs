using System;
using UnityEngine;

namespace VoidHeist
{
    /// <summary>
    /// Flips gravity between the floor and the ceiling deck on a timer.
    /// Players and loose objects fall toward <see cref="GravityDeck"/>; guards wear mag-boots and ignore it.
    /// </summary>
    public class GravityManager : MonoBehaviour
    {
        public static GravityManager Instance { get; private set; }

        [SerializeField, Tooltip("Seconds between flips.")] float interval = 40f;
        [SerializeField, Tooltip("Countdown beeps start this many seconds before a flip.")] float warningTime = 3f;

        /// <summary>True while everything falls toward the ceiling.</summary>
        public bool GravityUp { get; private set; }
        public Deck GravityDeck => GravityUp ? Deck.Ceiling : Deck.Floor;
        public float TimeLeft { get; private set; }
        public float Interval => interval;
        /// <summary>Stops the countdown, for menus or scripted moments.</summary>
        public bool Paused { get; set; }

        /// <summary>Called on each flip with the new value of <see cref="GravityUp"/>.</summary>
        public event Action<bool> Flipped;
        /// <summary>Called once per second during the last seconds before a flip.</summary>
        public event Action<int> WarningTick;

        int lastTick = -1;

        void Awake()
        {
            if (Instance != null && Instance != this) { Destroy(this); return; }
            Instance = this;
            TimeLeft = interval;
        }

        void OnDestroy()
        {
            if (Instance == this) Instance = null;
        }

        void Update()
        {
            if (Paused) return;
            TimeLeft -= Time.deltaTime;
            if (TimeLeft > 0f && TimeLeft <= warningTime)
            {
                int s = Mathf.CeilToInt(TimeLeft);
                if (s != lastTick) { lastTick = s; WarningTick?.Invoke(s); }
            }
            if (TimeLeft <= 0f) Flip();
        }

        public void Flip()
        {
            GravityUp = !GravityUp;
            TimeLeft = interval;
            lastTick = -1;
            Flipped?.Invoke(GravityUp);
        }

        /// <summary>Changes the flip interval; the current countdown is shortened if needed.</summary>
        public void SetInterval(float seconds)
        {
            interval = Mathf.Max(1f, seconds);
            TimeLeft = Mathf.Min(TimeLeft, interval);
        }
    }
}
