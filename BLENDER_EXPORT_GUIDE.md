# Blender to React Three Fiber Export Guide

## Step 1: Create Your Bell Pepper Model in Blender
1. Open Blender and delete the default cube
2. Add a mesh (Shift+A → Mesh → UV Sphere or start from scratch)
3. Model your bell pepper using:
   - **Edit Mode** (Tab) to shape the pepper
   - **Loop cuts** (Ctrl+R) to add detail
   - **Extrude** (E) to create the pepper's characteristic shape
   - **Scale** (S) and **Move** (G) to refine the form

## Step 2: Split the Bell Pepper for Animation
1. In **Edit Mode**, select faces for the top half
2. **Separate** selected faces: P → "Selection"
3. Name your objects: "BellPepper_Top" and "BellPepper_Bottom"
4. Position them with a small gap between halves

## Step 3: Apply Materials (Optional)
1. Switch to **Shading** workspace
2. Create materials with bell pepper colors:
   - **Top**: Green (#4a7c59)
   - **Bottom**: Darker green (#2d4a37)
   - **Interior**: Light color (#f0f0f0)

## Step 4: Export as GLTF
1. Select both objects (Shift+Click)
2. File → Export → glTF 2.0 (.gltf/.glb)
3. **Export settings**:
   - Format: **glTF Separate** (.gltf + .bin + textures)
   - Include: **Selected Objects**
   - Transform: **+Y Up**
   - Geometry: Check **Apply Modifiers**
4. Save as `bell-pepper.gltf` in `/public/models/`

## Step 5: Update Your App
Replace `TomatoTimer` with `BellPepperTimer` in `App.tsx`:

\`\`\`tsx
import { BellPepperTimer } from "./components/BellPepperTimer";

// In your JSX:
<BellPepperTimer timeLeft={timeLeft} totalTime={totalTime} />
\`\`\`

## Tips for Better Results:
- Keep polygon count reasonable (~1000-5000 faces)
- Use smooth shading (Object → Shade Smooth)
- Apply scale/rotation/location before export (Ctrl+A)
- Test in Blender's viewport shading modes
- Consider UV unwrapping for better textures

## File Structure:
```
public/
  models/
    bell-pepper.gltf      # Main model file
    bell-pepper.bin       # Geometry data
    textures/             # Any texture files
```

The component will automatically fall back to simple geometry if the model isn't found!