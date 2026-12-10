using System.Collections.Generic;
using UnityEngine;

namespace VoidHeist
{
    /// <summary>
    /// Something guards can see that isn't the player: Tamsin's Echo ghost or Sable's afterimage.
    /// Guards' suspicion from a stimulus stops at <see cref="cap"/>, so it can lure them but never trigger an alarm.
    /// </summary>
    public class Stimulus : MonoBehaviour
    {
        public static readonly List<Stimulus> Active = new List<Stimulus>();

        [Tooltip("Highest suspicion this stimulus can cause (100 = alarm).")]
        public float cap = 75f;
        [Tooltip("How quickly guards notice it compared with the player.")]
        public float rate = 1.1f;
        public Deck deck = Deck.Floor;

        void OnEnable() => Active.Add(this);
        void OnDisable() => Active.Remove(this);
    }
}
