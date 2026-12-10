using System;
using UnityEngine;

namespace VoidHeist
{
    /// <summary>The two walkable decks of the Inverted Treasury.</summary>
    public enum Deck { Floor = 0, Ceiling = 1 }

    /// <summary>Shared measurements of the prototype vault (metres).</summary>
    public static class LevelSpace
    {
        public const float FloorY = 0f;
        public const float CeilingY = 10f;
        public const float BodyHalfHeight = 0.9f;

        /// <summary>World up direction for someone standing on this deck.</summary>
        public static Vector3 Up(Deck deck) => deck == Deck.Floor ? Vector3.up : Vector3.down;

        /// <summary>Height of a standing body's centre on this deck.</summary>
        public static float CenterY(Deck deck) => deck == Deck.Floor ? FloorY + BodyHalfHeight : CeilingY - BodyHalfHeight;
    }

    /// <summary>Game-wide events, so systems don't need direct references to each other.</summary>
    public static class GameEvents
    {
        public static event Action<GuardAI> AlarmRaised;
        public static event Action ShardTaken;
        public static event Action<int> VoidHungerAdded;
        public static event Action<string, float> Toast;

        public static void RaiseAlarm(GuardAI guard) => AlarmRaised?.Invoke(guard);
        public static void TakeShard() => ShardTaken?.Invoke();
        public static void AddVoidHunger(int amount) => VoidHungerAdded?.Invoke(amount);
        public static void ShowToast(string message, float seconds = 3f) => Toast?.Invoke(message, seconds);
    }

    public struct NoiseEvent
    {
        public Vector3 position;
        public Deck deck;
        public float radius;
        public float strength;
    }

    /// <summary>Sounds the guards can hear: running steps, falling crates, tripwires, the Echo ghost.</summary>
    public static class NoiseSystem
    {
        public static event Action<NoiseEvent> Heard;

        public static void Emit(Vector3 position, Deck deck, float radius, float strength)
        {
            Heard?.Invoke(new NoiseEvent { position = position, deck = deck, radius = radius, strength = strength });
        }
    }

}
