# Void Heist — Unity version

These are the Unity (C#) scripts for Void Heist, plus a one-click tool that builds the first vault, the Inverted Treasury, as a playable test scene.

What's in it:

- **Gravity flip:** every 40 seconds the floor and ceiling swap; every 20 seconds once you hold the shard.
- **The crew:**
  - Sable's Phase steps you through glass, lasers and gold stacks.
  - Tamsin's Echo replays your last 3 seconds as a decoy.
  - Nill's Bubble holds you in place through a flip, but every use feeds the void.
- **Guards:**
  - They patrol, get suspicious, search, then raise the alarm.
  - They see further in light and when you run, glance up at the ceiling now and then, and hear running, landings and tripwires.
  - They chase you with a NavMesh, alert nearby guards, and catch you if they reach you.
- **The heist:** steal the shard, outrun the void and reach the docks. There are also tripwires and loose crates that fall when gravity flips.

## Setup on a Mac (Apple silicon, M1 or newer)

1. Install **Unity Hub** from unity.com/download and sign in. A free Personal licence is fine.
2. In Unity Hub, go to **Installs → Install Editor**, pick the latest **Unity 6 LTS** and tick **Android Build Support** (with OpenJDK and the Android SDK & NDK). The Apple silicon editor is chosen for you.
3. Go to **Projects → New project**, choose the **Universal 3D** template, name it `Void Heist` and create it.
4. In Finder, copy this repo's `unity/Assets/VoidHeist` folder into the new project's `Assets` folder.
5. Back in Unity, wait for the scripts to compile, then choose **Void Heist → Build Prototype Scene** from the top menu bar.
6. Press **Play**.

## Controls

| Action | Keyboard / mouse | Gamepad |
| --- | --- | --- |
| Move | WASD or arrow keys | Left stick |
| Run (louder) | Shift | Left trigger or stick click |
| Look around | Hold right mouse button and drag, or Q / E | Right stick |
| Phase (Sable) | 1 or J | X / Square |
| Echo (Tamsin) | 2 or K | Y / Triangle |
| Bubble (Nill) | 3 or L | B / Circle |
| Restart | R | Start |

## If something goes wrong

- **Errors about `UnityEngine.InputSystem`:**
  1. Open **Window → Package Manager → Unity Registry** and install **Input System**.
  2. Let Unity restart.
- **No text on screen:** choose **Window → TextMeshPro → Import TMP Essential Resources**, then build the scene again.
- **"This project doesn't use the Universal Render Pipeline":** create the project from the **Universal 3D** template.
- **Starting over:** building the scene again replaces it with a fresh one. Materials are kept in `Assets/VoidHeist/Generated`.

## How the code is laid out

```
Assets/VoidHeist/
  Editor/PrototypeSceneBuilder.cs   menu item that builds and saves Scenes/Prototype.unity
  Scripts/Core/      gravity timer, shared events and noise, light zones, phase and see-through markers
  Scripts/Player/    input (keyboard, mouse, gamepad, hooks for touch buttons), ceiling-walking controller, camera
  Scripts/Crew/      Phase, Echo and Bubble, plus the echo ghost
  Scripts/Guards/    guard brain (patrol → suspicious → search → alert) and its view cones and meters
  Scripts/Level/     NavMesh baked at start, the void, shard, docks, tripwires, falling crates, noise rings
  Scripts/Game/      win, lose and alarm rules, and the HUD
```

Tuning values (speeds, sight range, cooldowns, flip interval) appear in each component's Inspector when you select it in the scene.

## Still to come

- Touch controls and an Android build from Unity.
- The sound design from the phone version.
- Character models and animation in place of the blockout shapes.
- More vaults, story scenes between them, and saved progress.
