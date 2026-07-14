# EdgeVO-Baseline: Lightweight CNN-LSTM Visual Odometry

## 📝 Abstract

This repository presents the development of a lightweight Visual Odometry (VO) and Simultaneous Localization and Mapping (SLAM) pipeline. The project is designed as a Proof of Concept for real-time camera pose estimation on edge devices (CPU).

The current baseline architecture utilizes a frozen ResNet18 feature extractor followed by an LSTM to predict relative 3D displacement (Δx, Δy, Δz). While functional, this baseline serves as a foundation. The project is actively evolving towards a robust, real-time, end-to-end SLAM solution.

## 🗺️ Project Roadmap (Path A)
This repository is actively developed according to the following roadmap:

- [x] **Phase 1: Baseline Pose Prediction** 
  Initial CNN-LSTM implementation for relative camera pose estimation.
- [ ] **Phase 2: Real-Time Architecture Optimization** 
  Redesigning the spatial and temporal encoders to achieve real-time inference speeds (Target: 15–30 FPS on edge CPUs) without sacrificing significant accuracy.
- [ ] **Phase 3: Monocular Depth Estimation (Research Phase)** 
  Developing and integrating a lightweight model for single-image depth prediction.
- [ ] **Phase 4: End-to-End SLAM** 
  Fusing the optimized pose prediction with depth estimation to build a comprehensive, end-to-end 3D mapping and tracking system.
- [ ] **Phase 5: Global Optimization** 
  Implementing loop closure and bundle adjustment for long-term trajectory consistency.

## 📊 Results

### Trajectory Prediction
| Metric | Value |
|--------|-------|
| Validation Loss (MAE) | 0.024 m |
| RMSE | 0.049 m |
| Final Error (unscaled) | ~102 m |
| Final Error (scaled) | ~8.1 m |

### Inference Speed (CPU Benchmark)
Tested on various devices (Intel i5/i7, AMD Ryzen):

| Metric | Value |
|--------|-------|
| Time per sequence (5 frames) | 1.0 – 1.25 sec |
| Equivalent throughput | **0.8 – 1.0 seq/sec** |

### Trajectory Visualization

**Before scale alignment:**
![Trajectory](assets/trajectory.png)

**After scale alignment (optimal scale factor ≈ 0.206):**
![Scaled Trajectory](assets/scaled.png)

## 🏗️ Architecture

```
Input (5 frames) → ResNet18 (frozen) → LSTM (2 layers) → FC Head → (Δx, Δy, Δz)
```

- **Spatial encoder**: Pretrained ResNet18 (feature extraction)
- **Temporal encoder**: 2-layer LSTM with dropout
- **Output**: 3D displacement vector in meters

## 📦 Repository Structure

```
EdgeVO/
├── main.ipynb            # Model training & inference notebook
├── best_model.pth        # Pretrained model weights
├── server.js             # Node.js server for data collection
├── public/
│   └── index.html        # WebXR interface for mobile capture
├── assets/               # Trajectory visualizations
├── README.md
└── .gitignore
```

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/EdgeVO.git
cd EdgeVO
```

### 2. Install Python Dependencies

```bash
pip install torch torchvision numpy opencv-python matplotlib scipy tqdm
```

### 3. Run the Model

Open `main.ipynb` in Jupyter Notebook or Google Colab. 

### 4. Data Collection (Optional)
To collect your own dataset using ARCore on a mobile device, you need to set up a local HTTPS server. 
### 5. Train on Your Data

Update `dataset_path` in `main.ipynb`:

```python
self.dataset_path = 'dataset'  # or your custom path
```

## 📱 Mobile Data Collection

The web interface captures:
- 📸 JPEG frames from the camera
- 📍 ARCore position (X, Y, Z in meters)
- 🔄 ARCore orientation (alpha, beta, gamma)

Each session is saved as:
```
dataset/session_<timestamp>/
├── 000001.jpg
├── 000002.jpg
├── ...
├── ar_data.json    # Pose data
└── meta.json       # Session metadata
```

## 📄 License

MIT License

## 📧 Contact

For questions or collaborations, please open an issue or contact the authors.