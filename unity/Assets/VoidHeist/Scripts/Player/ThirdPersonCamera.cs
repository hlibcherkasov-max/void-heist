using UnityEngine;

namespace VoidHeist
{
    /// <summary>
    /// Follows the player from behind and rolls with her: on the ceiling deck the whole view turns upside down,
    /// so "up" on screen is always her head. Pulls in when a wall is between the camera and the player.
    /// </summary>
    public class ThirdPersonCamera : MonoBehaviour
    {
        [SerializeField] PlayerController target;
        [SerializeField] HeistInput input;
        [SerializeField] float distance = 6.2f;
        [SerializeField] float headHeight = 0.4f;
        [SerializeField, Range(-10f, 60f)] float pitch = 20f;
        [SerializeField] float minPitch = 4f, maxPitch = 55f;
        [SerializeField] float collisionRadius = 0.25f;
        [SerializeField] LayerMask collisionMask = ~0;

        float yaw;

        void Start()
        {
            if (target != null) yaw = target.transform.eulerAngles.y;
            if (input == null && target != null) input = target.GetComponent<HeistInput>();
        }

        void LateUpdate()
        {
            if (target == null) return;
            float roll = target.Roll;
            bool upsideDown = roll > 90f;
            if (input != null)
            {
                // Upside down the screen is mirrored, so horizontal look reverses to stay intuitive.
                yaw += input.Look.x * (upsideDown ? -1f : 1f);
                pitch = Mathf.Clamp(pitch - input.Look.y, minPitch, maxPitch);
            }

            Vector3 forward = Quaternion.Euler(0f, yaw, 0f) * Vector3.forward;
            Vector3 up = Quaternion.AngleAxis(roll, forward) * Vector3.up;
            Vector3 focus = target.transform.position + up * headHeight;
            float p = pitch * Mathf.Deg2Rad;
            Vector3 offset = -forward * Mathf.Cos(p) * distance + up * Mathf.Sin(p) * distance;
            float length = offset.magnitude;
            Vector3 dir = offset / length;
            if (Physics.SphereCast(focus, collisionRadius, dir, out RaycastHit hit, length, collisionMask, QueryTriggerInteraction.Ignore))
            {
                length = Mathf.Max(0.5f, hit.distance - 0.05f);
            }
            transform.position = focus + dir * length;
            transform.rotation = Quaternion.LookRotation(focus - transform.position, up);
        }
    }
}
