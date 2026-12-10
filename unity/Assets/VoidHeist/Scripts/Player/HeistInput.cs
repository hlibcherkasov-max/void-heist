using UnityEngine;
using UnityEngine.InputSystem;

namespace VoidHeist
{
    /// <summary>
    /// Reads keyboard, mouse and gamepad through the Input System.
    /// On-screen touch controls can drive the same values through the Set and Press methods.
    /// Keyboard: WASD or arrows to move, Shift to run, hold right mouse (or Q/E) to look, 1/2/3 for the crew.
    /// </summary>
    public class HeistInput : MonoBehaviour
    {
        [SerializeField] float mouseSensitivity = 0.15f;
        [SerializeField] float stickLookSpeed = 160f;
        [SerializeField] float keyLookSpeed = 110f;

        /// <summary>Movement, x = right, y = forward, length up to 1.</summary>
        public Vector2 Move { get; private set; }
        /// <summary>Camera turn this frame in degrees, x = yaw, y = pitch.</summary>
        public Vector2 Look { get; private set; }
        public bool Run { get; private set; }
        public bool Phase { get; private set; }
        public bool Echo { get; private set; }
        public bool Bubble { get; private set; }
        public bool Restart { get; private set; }

        Vector2 touchMove, touchLook;
        bool touchPhase, touchEcho, touchBubble;

        public void SetTouchMove(Vector2 v) => touchMove = Vector2.ClampMagnitude(v, 1f);
        public void AddTouchLook(Vector2 degrees) => touchLook += degrees;
        public void PressPhase() => touchPhase = true;
        public void PressEcho() => touchEcho = true;
        public void PressBubble() => touchBubble = true;

        void Update()
        {
            var kb = Keyboard.current;
            var mouse = Mouse.current;
            var pad = Gamepad.current;
            float dt = Time.unscaledDeltaTime;

            Vector2 move = touchMove;
            Vector2 look = touchLook;
            bool run = touchMove.magnitude > 0.93f;
            bool phase = touchPhase, echo = touchEcho, bubble = touchBubble, restart = false;
            touchLook = Vector2.zero;
            touchPhase = touchEcho = touchBubble = false;

            if (kb != null)
            {
                if (kb.wKey.isPressed || kb.upArrowKey.isPressed) move.y += 1f;
                if (kb.sKey.isPressed || kb.downArrowKey.isPressed) move.y -= 1f;
                if (kb.dKey.isPressed || kb.rightArrowKey.isPressed) move.x += 1f;
                if (kb.aKey.isPressed || kb.leftArrowKey.isPressed) move.x -= 1f;
                if (kb.qKey.isPressed) look.x -= keyLookSpeed * dt;
                if (kb.eKey.isPressed) look.x += keyLookSpeed * dt;
                run |= kb.leftShiftKey.isPressed || kb.rightShiftKey.isPressed;
                phase |= kb.digit1Key.wasPressedThisFrame || kb.jKey.wasPressedThisFrame;
                echo |= kb.digit2Key.wasPressedThisFrame || kb.kKey.wasPressedThisFrame;
                bubble |= kb.digit3Key.wasPressedThisFrame || kb.lKey.wasPressedThisFrame;
                restart |= kb.rKey.wasPressedThisFrame;
            }
            if (mouse != null && mouse.rightButton.isPressed)
            {
                look += mouse.delta.ReadValue() * mouseSensitivity;
            }
            if (pad != null)
            {
                move += pad.leftStick.ReadValue();
                look += pad.rightStick.ReadValue() * stickLookSpeed * dt;
                run |= pad.leftStickButton.isPressed || pad.leftTrigger.isPressed;
                phase |= pad.buttonWest.wasPressedThisFrame;
                echo |= pad.buttonNorth.wasPressedThisFrame;
                bubble |= pad.buttonEast.wasPressedThisFrame;
                restart |= pad.startButton.wasPressedThisFrame;
            }

            Move = Vector2.ClampMagnitude(move, 1f);
            Look = look;
            Run = run;
            Phase = phase;
            Echo = echo;
            Bubble = bubble;
            Restart = restart;
        }
    }
}
