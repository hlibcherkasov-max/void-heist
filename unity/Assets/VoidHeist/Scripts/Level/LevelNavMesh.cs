using System.Collections.Generic;
using UnityEngine;
using UnityEngine.AI;

namespace VoidHeist
{
    /// <summary>
    /// Builds the guards' walkable area from the floor-deck colliders under this object when the level starts.
    /// Keep ceiling-deck geometry outside this object so guards never path onto it.
    /// </summary>
    [DefaultExecutionOrder(-500)]
    public class LevelNavMesh : MonoBehaviour
    {
        [SerializeField] Vector3 boundsCenter = new Vector3(0f, 2f, 30f);
        [SerializeField] Vector3 boundsSize = new Vector3(30f, 8f, 66f);

        NavMeshDataInstance instance;

        void Awake()
        {
            var sources = new List<NavMeshBuildSource>();
            NavMeshBuilder.CollectSources(transform, ~0, NavMeshCollectGeometry.PhysicsColliders, 0, new List<NavMeshBuildMarkup>(), sources);
            var settings = NavMesh.GetSettingsByID(0);
            var data = NavMeshBuilder.BuildNavMeshData(settings, sources, new Bounds(boundsCenter, boundsSize), Vector3.zero, Quaternion.identity);
            if (data != null) instance = NavMesh.AddNavMeshData(data);
            else Debug.LogWarning("Void Heist: the guards' NavMesh could not be built.");
        }

        void OnDestroy()
        {
            if (instance.valid) NavMesh.RemoveNavMeshData(instance);
        }
    }
}
