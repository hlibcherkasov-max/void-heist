using UnityEngine;

namespace VoidHeist
{
    /// <summary>The docks. Reaching it with the shard wins the heist.</summary>
    public class ExtractionZone : MonoBehaviour
    {
        [SerializeField] float radius = 2.2f;
        [SerializeField] Renderer padRenderer;
        [SerializeField] Color idleColor = new Color(0.06f, 0.23f, 0.21f);
        [SerializeField] Color readyColor = new Color(0.35f, 0.95f, 0.6f);

        PlayerController player;
        Shard shard;
        MaterialPropertyBlock block;

        void Start()
        {
            player = FindFirstObjectByType<PlayerController>();
            shard = FindFirstObjectByType<Shard>();
            block = new MaterialPropertyBlock();
        }

        void Update()
        {
            bool ready = shard != null && shard.Taken;
            if (padRenderer != null)
            {
                padRenderer.GetPropertyBlock(block);
                Color c = ready ? readyColor * (1.2f + 0.4f * Mathf.Sin(Time.time * 4f)) : idleColor;
                block.SetColor("_BaseColor", c);
                block.SetColor("_EmissionColor", c * 2f);
                padRenderer.SetPropertyBlock(block);
            }
            if (!ready || player == null || player.Falling) return;
            Vector3 d = player.transform.position - transform.position;
            d.y = 0f;
            if (d.magnitude < radius && GameManager.Instance != null) GameManager.Instance.Win();
        }
    }
}
