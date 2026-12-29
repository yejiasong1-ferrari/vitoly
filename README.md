# Vitoly 🐼

[Open the studio](https://yejiasong1-ferrari.github.io/vitoly/)

**中文**　上传短视频，在检测到的头像中选择要替换的人，添加一张光线均匀的单人照片，生成并下载 MP4。如果人物出镜时间很短，可以在视频中暂停，再识别当前画面。

**Bahasa Indonesia**　Unggah video pendek, pilih orang yang ingin diganti dan tambahkan foto satu orang dengan pencahayaan merata. Buat dan unduh MP4. Jika seseorang hanya muncul sebentar, jeda video dan pindai bingkai tersebut.

Use only with permission. Clearly label shared results as AI-edited. This demo is for noncommercial research. Review the [model licenses](https://docs.facefusion.io/introduction/licenses) before use.

## Running locally

Use Node 22.12 or newer and a recent desktop Chromium browser. Run `npm ci` and `npm run dev` to start the local site. Run `npm run build` to create a static site in `dist`. WebCodecs requires localhost or HTTPS. Pages builds on pushes to main.

## How it works

- ONNX Runtime Web downloads [SCRFD and ArcFace](https://huggingface.co/facefusion/models-3.0.0) and [HyperSwap 1a](https://huggingface.co/facefusion/models-3.3.0) on demand. About 580 MB of model weights plus the runtime are needed on first use. Browser Cache Storage holds model data where available. No model weights are included in this repository.
- Video, portraits, facial descriptors and the result stay on the device. The site stores the language preference locally. No uploads or analytics. The hosting and model providers receive normal network requests.
- The app groups faces across sampled frames and compares each candidate against multiple reference embeddings during rendering. A five-point transform aligns the face, then the network's mask blends the new face into the original frame. Unmatched frames are retained.
- Mediabunny and WebCodecs produce H.264 MP4 at 30 fps, up to 1920 pixels on the long side and 1080 on the short side. Compatible audio is remuxed. H.264 MP4 with AAC is recommended. Decoder support varies, especially HEVC. Try a short clip first. Long clips, low memory, network restrictions, occlusion and sharp head turns may limit performance or make the swap inconsistent.
- The project uses [Lucide](https://lucide.dev), [Mediabunny](https://github.com/Vanilagy/mediabunny), [ONNX Runtime](https://github.com/microsoft/onnxruntime) and [Vite](https://vite.dev). Model interfaces follow [FaceFusion](https://github.com/facefusion/facefusion).
