using System.Collections.Generic;
using UnityEngine;

namespace VoidHeist
{
    /// <summary>A lit area. Anyone standing in it is spotted faster.</summary>
    public class LitZone : MonoBehaviour
    {
        static readonly List<LitZone> zones = new List<LitZone>();

        public float radius = 3.4f;
        public Deck deck = Deck.Floor;

        void OnEnable() => zones.Add(this);
        void OnDisable() => zones.Remove(this);

        public static bool IsLit(Vector3 position, Deck deck)
        {
            foreach (var z in zones)
            {
                if (z.deck != deck) continue;
                Vector3 d = position - z.transform.position;
                d.y = 0f;
                if (d.sqrMagnitude < z.radius * z.radius) return true;
            }
            return false;
        }
    }
}
