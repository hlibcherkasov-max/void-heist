using System;
using System.Collections.Generic;
using System.Reflection;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.AI;
using UnityEngine.Rendering;
using Object = UnityEngine.Object;
using URP = UnityEngine.Rendering.Universal;

namespace VoidHeist.EditorTools
{
    /// <summary>
    /// Menu: Void Heist > Build Prototype Scene.
    /// Builds a playable blockout of the Inverted Treasury (the same layout as the phone prototype):
    /// floor and ceiling decks, pillars, glass cases, light rigs, the vault wall with its door, laser grid and vent,
    /// the containment core with the shard, tripwires, crates, four patrolling guards, the void, and the docks.
    /// Run it again any time to rebuild the scene from scratch.
    /// </summary>
    public static class PrototypeSceneBuilder
    {
        const string Root = "Assets/VoidHeist";
        const string Generated = Root + "/Generated";
        const string ScenePath = Root + "/Scenes/Prototype.unity";
        const float W = 24f, HX = 12f, L = 60f, H = LevelSpace.CeilingY, VZ = 48f;

        static readonly Color Cyan = new Color(0.25f, 0.85f, 1f), Orange = new Color(1f, 0.54f, 0.16f), Violet = new Color(0.64f, 0.42f, 1f),
            Green = new Color(0.35f, 0.95f, 0.6f), Gold = new Color(0.88f, 0.66f, 0.24f);

        class Mats
        {
            public Material floor, ceiling, steel, armor, pillar, glass, gold, cyan, orange, violet, green, laser, voidDark,
                thiefSuit, thiefArmor, thiefGlow, thiefCloth, guardSuit, guardArmor, guardVisor, guardBoots,
                ghost, afterimage, cone, meter, ring, bubble, crate;
        }

        [MenuItem("Void Heist/Build Prototype Scene")]
        public static void Build()
        {
            if (Shader.Find("Universal Render Pipeline/Lit") == null)
            {
                EditorUtility.DisplayDialog("Void Heist", "This project doesn't use the Universal Render Pipeline. Create the project from Unity Hub's \"Universal 3D\" template, then run this again.", "OK");
                return;
            }
            if (!EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo()) return;

            EnsureTextMeshProResources();
            EnsureFolder(Root + "/Scenes");
            EnsureFolder(Generated);
            var m = CreateMaterials();

            var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            SetupLighting();

            var level = new GameObject("Level").transform;
            var floorNav = new GameObject("Floor Deck (guards walk here)").transform;
            floorNav.SetParent(level);
            var ceiling = new GameObject("Ceiling Deck").transform;
            ceiling.SetParent(level);
            var decor = new GameObject("Decor").transform;
            decor.SetParent(level);
            var bounds = new GameObject("Bounds").transform;
            bounds.SetParent(level);

            BuildDecks(m, floorNav, ceiling, decor, bounds);
            BuildHall(m, floorNav, ceiling, decor);
            BuildVault(m, floorNav, ceiling, decor, out Shard shard);
            BuildTripwires(m, floorNav, decor);
            BuildCrates(m, decor);
            floorNav.gameObject.AddComponent<LevelNavMesh>();

            var player = BuildPlayer(m);
            var cam = BuildCamera(player);
            BuildPostProcessing(cam);
            Set(player.GetComponent<PlayerController>(), "cameraTransform", cam.transform);
            BuildGuards(m);
            BuildSystems(m);

            EditorSceneManager.SaveScene(scene, ScenePath);
            AddToBuildSettings();
            Selection.activeGameObject = player.gameObject;
            EditorUtility.DisplayDialog("Void Heist", "The prototype vault is built and saved at " + ScenePath + ".\n\nPress Play.\nWASD move · Shift run · hold right mouse or Q/E to look · 1 Phase · 2 Echo · 3 Bubble · R restart.", "Play time");
        }

        // ---------- materials ----------

        static Mats CreateMaterials()
        {
            return new Mats
            {
                floor = Lit("Floor", new Color(0.05f, 0.08f, 0.15f), 0.6f, 0.75f),
                ceiling = Lit("Ceiling", new Color(0.05f, 0.07f, 0.12f), 0.7f, 0.5f),
                steel = Lit("Steel", new Color(0.09f, 0.11f, 0.17f), 0.85f, 0.6f),
                armor = Lit("Vault Armor", new Color(0.08f, 0.1f, 0.17f), 0.75f, 0.45f),
                pillar = Lit("Pillar", new Color(0.07f, 0.1f, 0.18f), 0.8f, 0.55f),
                glass = Transparent("Glass", "Universal Render Pipeline/Lit", new Color(0.5f, 0.72f, 1f, 0.18f)),
                gold = Lit("Gold", Gold, 1f, 0.78f, Gold * 0.15f),
                cyan = Lit("Neon Cyan", Cyan, 0f, 0.5f, Cyan * 2.5f),
                orange = Lit("Neon Orange", Orange, 0f, 0.5f, Orange * 2.5f),
                violet = Lit("Neon Violet", Violet, 0f, 0.5f, Violet * 3f),
                green = Lit("Neon Green", Green, 0f, 0.5f, Green * 2f),
                laser = Transparent("Laser Haze", "Universal Render Pipeline/Unlit", new Color(1f, 0.42f, 0.1f, 0.18f)),
                voidDark = Lit("Void", new Color(0.01f, 0f, 0.03f), 0f, 0.2f, new Color(0.25f, 0.08f, 0.45f)),
                thiefSuit = Lit("Thief Suit", new Color(0.09f, 0.12f, 0.19f), 0.35f, 0.4f),
                thiefArmor = Lit("Thief Armor", new Color(0.16f, 0.21f, 0.29f), 0.85f, 0.7f),
                thiefGlow = Lit("Thief Glow", Cyan, 0f, 0.5f, Cyan * 3f),
                thiefCloth = Lit("Thief Cloak", new Color(0.06f, 0.11f, 0.16f), 0f, 0.1f),
                guardSuit = Lit("Guard Suit", new Color(0.1f, 0.12f, 0.16f), 0.3f, 0.35f),
                guardArmor = Lit("Guard Armor", new Color(0.23f, 0.26f, 0.34f), 0.9f, 0.74f),
                guardVisor = Lit("Guard Visor", Orange, 0f, 0.5f, Orange * 3f),
                guardBoots = Lit("Mag Boots", new Color(0.25f, 0.72f, 1f), 0f, 0.5f, new Color(0.25f, 0.72f, 1f) * 2.5f),
                ghost = Transparent("Echo Ghost", "Universal Render Pipeline/Unlit", new Color(1f, 0.64f, 0.3f, 0.45f)),
                afterimage = Transparent("Phase Afterimage", "Universal Render Pipeline/Unlit", new Color(0.37f, 0.96f, 1f, 0.4f)),
                cone = Transparent("Guard Cone", "Universal Render Pipeline/Unlit", new Color(1f, 1f, 1f, 0.12f)),
                meter = Transparent("Guard Meter", "Universal Render Pipeline/Unlit", Color.white),
                ring = Transparent("Noise Ring", "Universal Render Pipeline/Particles/Unlit", new Color(0.25f, 0.88f, 0.77f, 1f)),
                bubble = Transparent("Nill Bubble", "Universal Render Pipeline/Unlit", new Color(0.61f, 0.42f, 1f, 0.16f)),
                crate = Lit("Crate", new Color(0.12f, 0.15f, 0.21f), 0.6f, 0.45f),
            };
        }

        static Material LoadOrCreate(string name, string shader)
        {
            string path = $"{Generated}/{name}.mat";
            var mat = AssetDatabase.LoadAssetAtPath<Material>(path);
            if (mat == null)
            {
                mat = new Material(Shader.Find(shader));
                AssetDatabase.CreateAsset(mat, path);
            }
            else mat.shader = Shader.Find(shader);
            return mat;
        }

        static Material Lit(string name, Color color, float metallic, float smoothness, Color emission = default)
        {
            var mat = LoadOrCreate(name, "Universal Render Pipeline/Lit");
            mat.SetColor("_BaseColor", color);
            mat.SetFloat("_Metallic", metallic);
            mat.SetFloat("_Smoothness", smoothness);
            if (emission.maxColorComponent > 0f)
            {
                mat.EnableKeyword("_EMISSION");
                mat.SetColor("_EmissionColor", emission);
                mat.globalIlluminationFlags = MaterialGlobalIlluminationFlags.RealtimeEmissive;
            }
            else mat.DisableKeyword("_EMISSION");
            EditorUtility.SetDirty(mat);
            return mat;
        }

        static Material Transparent(string name, string shader, Color color)
        {
            var mat = LoadOrCreate(name, shader);
            mat.SetColor("_BaseColor", color);
            mat.SetFloat("_Surface", 1f);
            mat.SetFloat("_Blend", 0f);
            mat.SetFloat("_Cull", (float)CullMode.Off);
            mat.SetFloat("_SrcBlend", (float)BlendMode.SrcAlpha);
            mat.SetFloat("_DstBlend", (float)BlendMode.OneMinusSrcAlpha);
            mat.SetFloat("_SrcBlendAlpha", (float)BlendMode.One);
            mat.SetFloat("_DstBlendAlpha", (float)BlendMode.OneMinusSrcAlpha);
            mat.SetFloat("_ZWrite", 0f);
            mat.SetOverrideTag("RenderType", "Transparent");
            mat.EnableKeyword("_SURFACE_TYPE_TRANSPARENT");
            mat.renderQueue = (int)RenderQueue.Transparent;
            mat.SetShaderPassEnabled("ShadowCaster", false);
            EditorUtility.SetDirty(mat);
            return mat;
        }

        // ---------- level ----------

        static void SetupLighting()
        {
            RenderSettings.ambientMode = AmbientMode.Flat;
            RenderSettings.ambientLight = new Color(0.1f, 0.12f, 0.2f);
            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.Linear;
            RenderSettings.fogColor = new Color(0.016f, 0.024f, 0.05f);
            RenderSettings.fogStartDistance = 25f;
            RenderSettings.fogEndDistance = 95f;
            RenderSettings.skybox = null;

            var sun = new GameObject("Key Light").AddComponent<Light>();
            sun.type = LightType.Directional;
            sun.color = new Color(0.55f, 0.62f, 1f);
            sun.intensity = 0.25f;
            sun.shadows = LightShadows.Soft;
            sun.transform.rotation = Quaternion.Euler(70f, -30f, 0f);
        }

        static void BuildDecks(Mats m, Transform floorNav, Transform ceiling, Transform decor, Transform bounds)
        {
            Box("Floor", floorNav, new Vector3(0f, -0.5f, L / 2f), new Vector3(W + 0.6f, 1f, L), m.floor);
            Box("Ceiling", ceiling, new Vector3(0f, H + 0.5f, L / 2f), new Vector3(W + 0.6f, 1f, L), m.ceiling);
            // Invisible walls keep the thief on the decks; the camera stops at them too.
            foreach (float s in new[] { -1f, 1f })
            {
                Invisible("Side Bound", bounds, new Vector3(s * (HX + 0.3f), H / 2f, L / 2f), new Vector3(0.6f, H + 2f, L + 2f));
                Box("Edge Light Floor", decor, new Vector3(s * (HX + 0.11f), 0.05f, L / 2f), new Vector3(0.22f, 0.1f, L), m.cyan, false);
                Box("Edge Light Ceiling", decor, new Vector3(s * (HX + 0.11f), H - 0.05f, L / 2f), new Vector3(0.22f, 0.1f, L), m.cyan, false);
                Box("Rail Floor", decor, new Vector3(s * HX, 1.1f, L / 2f), new Vector3(0.06f, 0.06f, L), m.cyan, false);
                Box("Rail Ceiling", decor, new Vector3(s * HX, H - 1.1f, L / 2f), new Vector3(0.06f, 0.06f, L), m.cyan, false);
                for (int i = 0; i <= 20; i++)
                {
                    Box("Rail Post", decor, new Vector3(s * HX, 0.55f, i * 3f), new Vector3(0.09f, 1.1f, 0.09f), m.steel, false);
                    Box("Rail Post", decor, new Vector3(s * HX, H - 0.55f, i * 3f), new Vector3(0.09f, 1.1f, 0.09f), m.steel, false);
                }
            }
            Invisible("Front Bound", bounds, new Vector3(0f, H / 2f, -0.3f), new Vector3(W + 2f, H + 2f, 0.6f));
            Box("Back Window", bounds, new Vector3(0f, H / 2f, L + 0.1f), new Vector3(W, H, 0.2f), m.glass);
            for (int i = 0; i < 10; i++) Box("Ceiling Rib", decor, new Vector3(0f, H - 0.05f, 3f + i * 6f), new Vector3(W, 0.1f, 0.35f), m.steel, false);
            Box("Hazard Stripe", decor, new Vector3(0f, 0.02f, 8.5f), new Vector3(W, 0.04f, 0.5f), m.orange, false);
        }

        static void BuildHall(Mats m, Transform floorNav, Transform ceiling, Transform decor)
        {
            foreach (float z in new[] { 16f, 28f, 40f })
                foreach (float x in new[] { -6f, 6f })
                {
                    Box("Pillar", floorNav, new Vector3(x, H / 2f, z), new Vector3(2f, H, 2f), m.pillar);
                    Box("Pillar Light", decor, new Vector3(x, H / 2f, z - 1.01f), new Vector3(0.12f, H - 1.2f, 0.02f), m.cyan, false);
                    Box("Pillar Light", decor, new Vector3(x, H / 2f, z + 1.01f), new Vector3(0.12f, H - 1.2f, 0.02f), m.cyan, false);
                    Box("Pillar Ring", decor, new Vector3(x, 0.2f, z), new Vector3(2.3f, 0.4f, 2.3f), m.cyan, false);
                    Box("Pillar Ring", decor, new Vector3(x, H - 0.2f, z), new Vector3(2.3f, 0.4f, 2.3f), m.cyan, false);
                    Box("Pillar Band", decor, new Vector3(x, H / 2f, z), new Vector3(2.12f, 0.14f, 2.12f), m.orange, false);
                }

            // Glass cases: phaseable, block sight on the floor deck.
            foreach (var c in new[] { new Vector4(0f, 21f, 5f, 1.2f), new Vector4(0f, 33f, 5f, 1.2f), new Vector4(-9.5f, 22f, 1.2f, 5f), new Vector4(9.5f, 30f, 1.2f, 5f), new Vector4(-9.5f, 39f, 1.2f, 4f) })
            {
                var glass = Box("Glass Case", floorNav, new Vector3(c.x, 1.1f, c.y), new Vector3(c.z, 2.2f, c.w), m.glass);
                glass.AddComponent<Phaseable>();
                Box("Case Base", decor, new Vector3(c.x, 0.25f, c.y), new Vector3(c.z + 0.1f, 0.5f, c.w + 0.1f), m.steel, false);
                Box("Case Light", decor, new Vector3(c.x, 0.52f, c.y), new Vector3(c.z + 0.12f, 0.05f, c.w + 0.12f), m.cyan, false);
                Box("Gold", decor, new Vector3(c.x, 0.85f, c.y), new Vector3(c.z * 0.6f, 0.3f, c.w * 0.5f), m.gold, false);
            }

            // Light rigs hang from the ceiling deck: obstacles up there, pools of light below.
            foreach (float z in new[] { 14f, 27f, 39f })
            {
                Box("Light Rig", ceiling, new Vector3(0f, H - 0.65f, z), new Vector3(3f, 1.3f, 3f), m.steel);
                Box("Light Rig Glow", decor, new Vector3(0f, H - 1.32f, z), new Vector3(2.4f, 0.04f, 2.4f), m.cyan, false);
                var light = new GameObject("Rig Light").AddComponent<Light>();
                light.transform.SetParent(decor);
                light.transform.position = new Vector3(0f, H - 2.2f, z);
                light.type = LightType.Point;
                light.color = new Color(0.75f, 0.9f, 1f);
                light.range = 15f;
                light.intensity = 3f;
                light.shadows = LightShadows.Soft;
                AddLitZone(decor, new Vector3(0f, 0f, z), 3.4f, Deck.Floor);
                AddLitZone(decor, new Vector3(0f, H, z), 2.9f, Deck.Ceiling);
            }

            // Cable trays on the ceiling deck: phaseable.
            foreach (var p in new[] { new Vector3(6f, 23.5f, 8f), new Vector3(-6f, 34f, 8f), new Vector3(-9f, 44.5f, 6f) })
            {
                var tray = Box("Cable Tray", ceiling, new Vector3(p.x, H - 0.35f, p.y), new Vector3(p.z, 0.7f, 0.8f), m.steel);
                tray.AddComponent<Phaseable>();
                Box("Cable", decor, new Vector3(p.x, H - 0.75f, p.y - 0.2f), new Vector3(p.z, 0.07f, 0.07f), m.cyan, false);
                Box("Cable", decor, new Vector3(p.x, H - 0.75f, p.y + 0.2f), new Vector3(p.z, 0.07f, 0.07f), m.orange, false);
            }
        }

        static void BuildVault(Mats m, Transform floorNav, Transform ceiling, Transform decor, out Shard shard)
        {
            // Lower wall (floor deck): a door in the middle and a laser grid on the left.
            Box("Vault Wall", floorNav, new Vector3(-10.5f, 2.5f, VZ), new Vector3(3f, 5f, 1f), m.armor);
            Box("Vault Wall", floorNav, new Vector3(-4.3f, 2.5f, VZ), new Vector3(5.4f, 5f, 1f), m.armor);
            Box("Vault Wall", floorNav, new Vector3(6.8f, 2.5f, VZ), new Vector3(10.4f, 5f, 1f), m.armor);
            var grid = Box("Laser Grid", floorNav, new Vector3(-8f, 2.5f, VZ), new Vector3(2f, 5f, 0.5f), m.laser);
            grid.AddComponent<Phaseable>();
            grid.AddComponent<SeeThrough>();
            for (int k = 0; k < 6; k++) Box("Laser", decor, new Vector3(-8f, 0.35f + k * 0.8f, VZ), new Vector3(2f, 0.03f, 0.03f), m.orange, false);
            // Upper wall (ceiling deck): a vent on the right.
            Box("Vault Wall Upper", ceiling, new Vector3(-2.5f, 7.5f, VZ), new Vector3(19f, 5f, 1f), m.armor);
            Box("Vault Wall Upper", ceiling, new Vector3(10.6f, 7.5f, VZ), new Vector3(2.8f, 5f, 1f), m.armor);
            Box("Door Frame", decor, new Vector3(-1.6f, 2.5f, VZ - 0.56f), new Vector3(0.16f, 5f, 0.16f), m.cyan, false);
            Box("Door Frame", decor, new Vector3(1.6f, 2.5f, VZ - 0.56f), new Vector3(0.16f, 5f, 0.16f), m.cyan, false);
            Box("Vent Frame", decor, new Vector3(8.1f, 5.06f, VZ - 0.56f), new Vector3(2.3f, 0.12f, 0.12f), m.cyan, false);
            Box("Wall Stripe", decor, new Vector3(0f, 4.95f, VZ - 0.52f), new Vector3(W, 0.14f, 0.06f), m.orange, false);

            // Vault floor tint and the gold stacks.
            Box("Vault Floor Tint", decor, new Vector3(0f, 0.01f, 54f), new Vector3(W, 0.005f, 12f), Lit("Vault Floor Tint", new Color(0.08f, 0.05f, 0.16f), 0.6f, 0.75f, Violet * 0.2f), false);
            foreach (float x in new[] { -6f, 6f })
            {
                var stack = Box("Gold Stack", floorNav, new Vector3(x, 0.7f, 55f), new Vector3(2f, 1.4f, 2f), m.gold);
                stack.AddComponent<Phaseable>();
            }

            // Containment core: spans both decks.
            // Unity's cylinder primitive comes with a capsule collider; swap it for the real cylinder shape.
            var core = Cylinder("Containment Core", floorNav, new Vector3(0f, H / 2f, 55f), 1f, H, m.glass, false);
            core.AddComponent<MeshCollider>().convex = true;
            Cylinder("Core Beam", decor, new Vector3(0f, H / 2f, 55f), 0.3f, H, m.violet, false);
            Cylinder("Core Base", decor, new Vector3(0f, 0.2f, 55f), 1.5f, 0.4f, m.steel, false);
            Cylinder("Core Cap", decor, new Vector3(0f, H - 0.2f, 55f), 1.5f, 0.4f, m.steel, false);
            var coreLight = new GameObject("Core Light").AddComponent<Light>();
            coreLight.transform.SetParent(decor);
            coreLight.transform.position = new Vector3(0f, 3f, 55f);
            coreLight.type = LightType.Point;
            coreLight.color = new Color(0.75f, 0.45f, 1f);
            coreLight.range = 14f;
            coreLight.intensity = 3f;
            AddLitZone(decor, new Vector3(0f, 0f, 55f), 3.8f, Deck.Floor);

            var shardGo = Box("Reality Shard", decor, new Vector3(0f, 1.6f, 55f), new Vector3(0.42f, 0.42f, 0.42f), m.violet, false);
            shardGo.transform.rotation = Quaternion.Euler(45f, 0f, 45f);
            shardGo.transform.localScale = new Vector3(0.42f, 0.6f, 0.42f);
            shard = shardGo.AddComponent<Shard>();
            Set(shard, "coreLight", coreLight);

            // The docks: extraction pad near the start.
            var pad = Cylinder("Extraction Pad", decor, new Vector3(0f, 0.03f, 3f), 2.2f, 0.06f, m.green, false);
            var zone = new GameObject("Extraction").AddComponent<ExtractionZone>();
            zone.transform.position = new Vector3(0f, 0f, 3f);
            Set(zone, "padRenderer", pad.GetComponent<Renderer>());
            var dockLight = new GameObject("Dock Light").AddComponent<Light>();
            dockLight.transform.SetParent(decor);
            dockLight.transform.position = new Vector3(0f, 5f, 4f);
            dockLight.type = LightType.Point;
            dockLight.color = new Color(0.55f, 1f, 0.82f);
            dockLight.range = 12f;
            dockLight.intensity = 2f;
        }

        static void BuildTripwires(Mats m, Transform floorNav, Transform decor)
        {
            foreach (var t in new[] { new Vector3(-12f, -7f, 30.5f), new Vector3(7f, 12f, 36.5f) })
            {
                var go = new GameObject("Tripwire");
                go.transform.SetParent(decor);
                go.transform.position = new Vector3(0f, 0f, t.z);
                var wire = go.AddComponent<Tripwire>();
                var beams = new List<Object>();
                foreach (float y in new[] { 0.45f, 1.15f })
                {
                    var beamMat = Lit("Tripwire Beam", Orange, 0f, 0.5f, Orange * 3f);
                    beams.Add(Box("Beam", go.transform, new Vector3((t.x + t.y) / 2f, y, t.z), new Vector3(t.y - t.x - 0.3f, 0.025f, 0.025f), beamMat, false).GetComponent<Renderer>());
                }
                foreach (float x in new[] { t.x + 0.15f, t.y - 0.15f })
                {
                    Box("Emitter", floorNav, new Vector3(x, 0.75f, t.z), new Vector3(0.26f, 1.5f, 0.26f), m.steel);
                    Box("Emitter Light", decor, new Vector3(x, 1.52f, t.z), new Vector3(0.28f, 0.06f, 0.28f), m.orange, false);
                }
                var so = new SerializedObject(wire);
                so.FindProperty("x0").floatValue = t.x;
                so.FindProperty("x1").floatValue = t.y;
                var arr = so.FindProperty("beams");
                arr.arraySize = beams.Count;
                for (int i = 0; i < beams.Count; i++) arr.GetArrayElementAtIndex(i).objectReferenceValue = beams[i];
                so.ApplyModifiedPropertiesWithoutUndo();
            }
        }

        static void BuildCrates(Mats m, Transform decor)
        {
            foreach (var p in new[] { new Vector2(-4f, 17f), new Vector2(4f, 24f), new Vector2(-8f, 31f), new Vector2(8f, 43f), new Vector2(-3f, 40f), new Vector2(3f, 12f) })
            {
                var crate = Box("Loose Crate", decor, new Vector3(p.x, 0.4f, p.y), new Vector3(0.8f, 0.8f, 0.8f), m.crate, false);
                crate.transform.rotation = Quaternion.Euler(0f, UnityEngine.Random.Range(0f, 90f), 0f);
                crate.AddComponent<FallingCrate>();
                var stripe = Box("Crate Light", crate.transform, Vector3.zero, Vector3.one, m.cyan, false).transform;
                stripe.localPosition = new Vector3(0f, 0f, 0.51f);
                stripe.localRotation = Quaternion.identity;
                stripe.localScale = new Vector3(0.6f, 0.06f, 0.02f);
            }
        }

        // ---------- characters ----------

        static PlayerController BuildPlayer(Mats m)
        {
            var root = new GameObject("Player (Sable)");
            root.tag = "Player";
            root.transform.position = new Vector3(0f, LevelSpace.CenterY(Deck.Floor) + 0.05f, 6.5f);
            var cc = root.AddComponent<CharacterController>();
            cc.center = Vector3.zero;
            cc.height = LevelSpace.BodyHalfHeight * 2f;
            cc.radius = 0.35f;
            cc.stepOffset = 0.1f;
            cc.skinWidth = 0.05f;
            cc.slopeLimit = 50f;
            var input = root.AddComponent<HeistInput>();

            var pivot = new GameObject("Pivot").transform;
            pivot.SetParent(root.transform, false);
            var model = new GameObject("Model").transform;
            model.SetParent(pivot, false);
            model.localPosition = new Vector3(0f, -LevelSpace.BodyHalfHeight, 0f);
            Part(PrimitiveType.Capsule, "Body", model, new Vector3(0f, 1.05f, 0f), new Vector3(0.55f, 0.48f, 0.42f), m.thiefSuit);
            Part(PrimitiveType.Cube, "Chest Plate", model, new Vector3(0f, 1.2f, 0.17f), new Vector3(0.42f, 0.32f, 0.08f), m.thiefArmor);
            Part(PrimitiveType.Sphere, "Head", model, new Vector3(0f, 1.62f, 0f), new Vector3(0.32f, 0.34f, 0.32f), m.thiefSuit);
            Part(PrimitiveType.Sphere, "Hood", model, new Vector3(0f, 1.66f, -0.03f), new Vector3(0.4f, 0.4f, 0.42f), m.thiefCloth);
            Part(PrimitiveType.Cube, "Mask Visor", model, new Vector3(0f, 1.62f, 0.17f), new Vector3(0.24f, 0.06f, 0.06f), m.thiefGlow);
            foreach (float s in new[] { -1f, 1f })
            {
                Part(PrimitiveType.Capsule, "Leg", model, new Vector3(0.11f * s, 0.42f, 0f), new Vector3(0.17f, 0.42f, 0.17f), m.thiefSuit);
                Part(PrimitiveType.Cube, "Leg Light", model, new Vector3(0.11f * s, 0.4f, 0.09f), new Vector3(0.03f, 0.3f, 0.02f), m.thiefGlow);
                Part(PrimitiveType.Capsule, "Arm", model, new Vector3(0.33f * s, 1.12f, 0f), new Vector3(0.13f, 0.32f, 0.13f), m.thiefArmor);
            }
            Part(PrimitiveType.Cube, "Cloak", model, new Vector3(0f, 1.05f, -0.24f), new Vector3(0.5f, 0.92f, 0.03f), m.thiefCloth);
            Part(PrimitiveType.Cube, "Cloak Light", model, new Vector3(0f, 1.12f, -0.26f), new Vector3(0.03f, 0.5f, 0.02f), m.thiefGlow);
            Part(PrimitiveType.Cube, "Cloak Light", model, new Vector3(0f, 0.62f, -0.26f), new Vector3(0.44f, 0.03f, 0.02f), m.thiefGlow);

            var bubble = Part(PrimitiveType.Sphere, "Nill Bubble", root.transform, Vector3.zero, Vector3.one * 2.4f, m.bubble);
            bubble.transform.localPosition = Vector3.zero;

            var controller = root.AddComponent<PlayerController>();
            Set(controller, "pivot", pivot);
            Set(controller, "input", input);
            var crew = root.AddComponent<CrewAbilities>();
            Set(crew, "afterimageMaterial", m.afterimage);
            Set(crew, "ghostMaterial", m.ghost);
            Set(crew, "bubbleVisual", bubble);
            bubble.SetActive(false);
            return controller;
        }

        static Camera BuildCamera(PlayerController player)
        {
            var go = new GameObject("Main Camera");
            go.tag = "MainCamera";
            var cam = go.AddComponent<Camera>();
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = new Color(0.016f, 0.024f, 0.05f);
            cam.nearClipPlane = 0.1f;
            cam.farClipPlane = 250f;
            cam.fieldOfView = 62f;
            go.AddComponent<AudioListener>();
            go.transform.position = player.transform.position + new Vector3(0f, 2.5f, -6f);
            var follow = go.AddComponent<ThirdPersonCamera>();
            Set(follow, "target", player);
            Set(follow, "input", player.GetComponent<HeistInput>());
            return cam;
        }

        // Bloom makes the neon and emissive trims glow, like the phone version.
        static void BuildPostProcessing(Camera cam)
        {
            string path = Generated + "/Void Heist Look.asset";
            AssetDatabase.DeleteAsset(path);
            var profile = ScriptableObject.CreateInstance<VolumeProfile>();
            AssetDatabase.CreateAsset(profile, path);

            var bloom = profile.Add<URP.Bloom>(true);
            bloom.threshold.Override(0.9f);
            bloom.intensity.Override(1.3f);
            bloom.scatter.Override(0.7f);
            var tone = profile.Add<URP.Tonemapping>(true);
            tone.mode.Override(URP.TonemappingMode.ACES);
            var grade = profile.Add<URP.ColorAdjustments>(true);
            grade.postExposure.Override(0.35f);
            grade.contrast.Override(12f);
            var vignette = profile.Add<URP.Vignette>(true);
            vignette.intensity.Override(0.35f);
            vignette.smoothness.Override(0.5f);
            foreach (var component in profile.components)
            {
                component.hideFlags = HideFlags.HideInInspector | HideFlags.HideInHierarchy;
                AssetDatabase.AddObjectToAsset(component, profile);
            }
            EditorUtility.SetDirty(profile);
            AssetDatabase.SaveAssets();

            var volume = new GameObject("Post Processing").AddComponent<Volume>();
            volume.isGlobal = true;
            volume.sharedProfile = profile;

            if (!cam.TryGetComponent(out URP.UniversalAdditionalCameraData data)) data = cam.gameObject.AddComponent<URP.UniversalAdditionalCameraData>();
            data.renderPostProcessing = true;
            data.antialiasing = URP.AntialiasingMode.SubpixelMorphologicalAntiAliasing;
        }

        static void BuildGuards(Mats m)
        {
            var routes = new[]
            {
                new[] { new Vector2(-10f, 15f), new Vector2(-10f, 26f), new Vector2(-3f, 26f), new Vector2(-3f, 15f) },
                new[] { new Vector2(9f, 19f), new Vector2(3f, 19f), new Vector2(3f, 36f), new Vector2(10f, 36f) },
                new[] { new Vector2(-6f, 45f), new Vector2(6f, 45f) },
                new[] { new Vector2(-4f, 51f), new Vector2(4f, 51f), new Vector2(4f, 58f), new Vector2(-4f, 58f) },
            };
            var parent = new GameObject("Guards").transform;
            for (int g = 0; g < routes.Length; g++)
            {
                var route = new GameObject($"Route {g + 1}").transform;
                route.SetParent(parent);
                var points = new Transform[routes[g].Length];
                for (int i = 0; i < points.Length; i++)
                {
                    points[i] = new GameObject($"Waypoint {i + 1}").transform;
                    points[i].SetParent(route);
                    points[i].position = new Vector3(routes[g][i].x, 0f, routes[g][i].y);
                }

                var guard = new GameObject($"Guard {g + 1}");
                guard.transform.SetParent(parent);
                guard.transform.position = points[0].position;
                var agent = guard.AddComponent<NavMeshAgent>();
                agent.radius = 0.4f;
                agent.height = 1.9f;
                agent.speed = 1.7f;
                agent.acceleration = 12f;
                agent.angularSpeed = 0f;
                agent.stoppingDistance = 0.2f;
                agent.enabled = false; // GuardAI turns it on once the NavMesh is built at runtime
                var ai = guard.AddComponent<GuardAI>();
                ai.waypoints = points;
                var visuals = guard.AddComponent<GuardVisuals>();
                Set(visuals, "coneMaterial", m.cone);
                Set(visuals, "meterMaterial", m.meter);

                var model = guard.transform;
                Part(PrimitiveType.Capsule, "Body", model, new Vector3(0f, 1.05f, 0f), new Vector3(0.7f, 0.55f, 0.52f), m.guardSuit);
                Part(PrimitiveType.Cube, "Chest Armor", model, new Vector3(0f, 1.22f, 0.2f), new Vector3(0.56f, 0.42f, 0.1f), m.guardArmor);
                Part(PrimitiveType.Cube, "Chest Lamp", model, new Vector3(0f, 1.3f, 0.26f), new Vector3(0.06f, 0.24f, 0.02f), m.guardVisor);
                Part(PrimitiveType.Sphere, "Helmet", model, new Vector3(0f, 1.72f, 0f), new Vector3(0.4f, 0.42f, 0.44f), m.guardArmor);
                Part(PrimitiveType.Cube, "Visor", model, new Vector3(0f, 1.74f, 0.19f), new Vector3(0.3f, 0.08f, 0.08f), m.guardVisor);
                foreach (float s in new[] { -1f, 1f })
                {
                    Part(PrimitiveType.Sphere, "Shoulder Plate", model, new Vector3(0.36f * s, 1.42f, 0f), new Vector3(0.28f, 0.2f, 0.3f), m.guardArmor);
                    Part(PrimitiveType.Capsule, "Leg", model, new Vector3(0.14f * s, 0.42f, 0f), new Vector3(0.2f, 0.42f, 0.2f), m.guardSuit);
                    Part(PrimitiveType.Cube, "Mag Boot", model, new Vector3(0.14f * s, 0.07f, 0.04f), new Vector3(0.2f, 0.14f, 0.32f), m.guardBoots);
                }
                Part(PrimitiveType.Cube, "Rifle", model, new Vector3(0.12f, 1.1f, 0.42f), new Vector3(0.08f, 0.12f, 0.7f), m.steel);
                Part(PrimitiveType.Cube, "Rifle Light", model, new Vector3(0.16f, 1.13f, 0.46f), new Vector3(0.02f, 0.02f, 0.45f), m.guardVisor);
            }
        }

        static void BuildSystems(Mats m)
        {
            var systems = new GameObject("Systems");
            systems.AddComponent<GravityManager>();
            systems.AddComponent<GameManager>();
            var rings = systems.AddComponent<NoiseRings>();
            Set(rings, "ringMaterial", m.ring);

            var voidRoot = new GameObject("The Void");
            var wall = voidRoot.AddComponent<VoidWall>();
            Set(wall, "back", Box("Void Back", voidRoot.transform, Vector3.zero, Vector3.one, m.voidDark, false).transform);
            Set(wall, "left", Box("Void Left", voidRoot.transform, Vector3.zero, Vector3.one, m.voidDark, false).transform);
            Set(wall, "right", Box("Void Right", voidRoot.transform, Vector3.zero, Vector3.one, m.voidDark, false).transform);

            new GameObject("HUD").AddComponent<HUD>();
        }

        // ---------- helpers ----------

        static GameObject Box(string name, Transform parent, Vector3 center, Vector3 size, Material mat, bool collider = true)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cube);
            go.name = name;
            go.transform.SetParent(parent, false);
            go.transform.position = center;
            go.transform.localScale = size;
            go.GetComponent<Renderer>().sharedMaterial = mat;
            if (!collider) Object.DestroyImmediate(go.GetComponent<Collider>());
            return go;
        }

        static GameObject Cylinder(string name, Transform parent, Vector3 center, float radius, float height, Material mat, bool collider)
        {
            var go = GameObject.CreatePrimitive(PrimitiveType.Cylinder);
            go.name = name;
            go.transform.SetParent(parent, false);
            go.transform.position = center;
            go.transform.localScale = new Vector3(radius * 2f, height / 2f, radius * 2f);
            go.GetComponent<Renderer>().sharedMaterial = mat;
            if (!collider) Object.DestroyImmediate(go.GetComponent<Collider>());
            return go;
        }

        static void Invisible(string name, Transform parent, Vector3 center, Vector3 size)
        {
            var go = new GameObject(name);
            go.transform.SetParent(parent, false);
            go.transform.position = center;
            go.AddComponent<BoxCollider>().size = size;
        }

        static GameObject Part(PrimitiveType type, string name, Transform parent, Vector3 localPos, Vector3 localScale, Material mat)
        {
            var go = GameObject.CreatePrimitive(type);
            go.name = name;
            Object.DestroyImmediate(go.GetComponent<Collider>());
            go.transform.SetParent(parent, false);
            go.transform.localPosition = localPos;
            go.transform.localScale = localScale;
            go.GetComponent<Renderer>().sharedMaterial = mat;
            return go;
        }

        static void AddLitZone(Transform parent, Vector3 position, float radius, Deck deck)
        {
            var go = new GameObject(deck == Deck.Floor ? "Lit Zone (floor)" : "Lit Zone (ceiling)");
            go.transform.SetParent(parent);
            go.transform.position = position;
            var zone = go.AddComponent<LitZone>();
            zone.radius = radius;
            zone.deck = deck;
        }

        static void Set(Object target, string field, Object value)
        {
            var so = new SerializedObject(target);
            var prop = so.FindProperty(field);
            if (prop == null) { Debug.LogError($"Void Heist builder: {target.GetType().Name} has no field '{field}'."); return; }
            prop.objectReferenceValue = value;
            so.ApplyModifiedPropertiesWithoutUndo();
        }

        static void EnsureFolder(string path)
        {
            if (AssetDatabase.IsValidFolder(path)) return;
            string parent = System.IO.Path.GetDirectoryName(path).Replace('\\', '/');
            EnsureFolder(parent);
            AssetDatabase.CreateFolder(parent, System.IO.Path.GetFileName(path));
        }

        static void AddToBuildSettings()
        {
            var scenes = new List<EditorBuildSettingsScene>(EditorBuildSettings.scenes);
            if (!scenes.Exists(s => s.path == ScenePath)) scenes.Insert(0, new EditorBuildSettingsScene(ScenePath, true));
            EditorBuildSettings.scenes = scenes.ToArray();
        }

        // The HUD uses TextMeshPro; its essential font resources must be imported once per project.
        static void EnsureTextMeshProResources()
        {
            if (Resources.Load("TMP Settings") != null) return;
            foreach (var asm in AppDomain.CurrentDomain.GetAssemblies())
            {
                var type = asm.GetType("TMPro.TMP_PackageResourceImporter");
                if (type == null) continue;
                var method = type.GetMethod("ImportResources", BindingFlags.Public | BindingFlags.Static, null, new[] { typeof(bool), typeof(bool), typeof(bool) }, null);
                if (method == null) continue;
                method.Invoke(null, new object[] { true, false, false });
                return;
            }
            Debug.LogWarning("Void Heist: import TextMeshPro's essential resources (Window > TextMeshPro > Import TMP Essential Resources) so the HUD text shows.");
        }
    }
}
