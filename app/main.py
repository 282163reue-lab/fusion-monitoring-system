import time
from fastapi import FastAPI,WebSocket, WebSocketDisconnect
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from fastapi.responses import FileResponse, StreamingResponse
from api.endpoints import router
import uvicorn
import asyncio
import cv2
import os
import time
import threading
import numpy as np
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, StreamingResponse, Response   # 加上 Response
from api.endpoints import router
import uvicorn
import asyncio

app = FastAPI(title="智能融合监控系统")

# 挂载静态文件目录（CSS/JS/HTML）
app.mount("/static", StaticFiles(directory="static"), name="static")

# 注册 API 路由
app.include_router(router, prefix="/api")

# ---------- WebSocket 实时数据推送 ----------
class ConnectionManager:
    def __init__(self):
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except:
                pass

manager = ConnectionManager()

@app.websocket("/ws/data")
async def websocket_data(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        # 每2秒推送一次数据
        while True:
            # 这里调用 endpoints 中的模拟数据生成函数（也可以改为真实传感器读取）
            from api.endpoints import generate_visible_cams, generate_infrared_cams, get_thresholds_sync
            data = {
                "visible": generate_visible_cams(),
                "infrared": generate_infrared_cams(),
                "thresholds": get_thresholds_sync()
            }
            await manager.broadcast(data)
            await asyncio.sleep(2)
    except WebSocketDisconnect:
        manager.disconnect(websocket)

# 可选：根路径返回主页面
from fastapi.responses import FileResponse
@app.get("/")
async def root():
    return FileResponse("static/index.html")


# ---------- 摄像头配置 ----------
# 根据你的实际设备修改索引
CAMERA_MAPPING = {
    "VIS-CAM-01": 0,  # 可见光摄像头1
    "VIS-CAM-02": 1,  # 可见光摄像头2
    "IR-CAM-01": 2,  # 红外摄像头1（如果无独立红外设备，可暂时用0并添加伪彩色）
    "IR-CAM-02": 3,  # 红外摄像头2
}


# 视频流生成器（支持指定摄像头索引，并增加断线重连）
def generate_video_stream(camera_id: int, simulate_infrared: bool = False):
    cap = None
    while True:
        if cap is None or not cap.isOpened():
            cap = cv2.VideoCapture(camera_id)
            if not cap.isOpened():
                # 摄像头打开失败，等待1秒后重试
                time.sleep(1)
                continue
        success, frame = cap.read()
        if not success:
            cap.release()
            cap = None
            continue

        # 如果 simulate_infrared 为 True，则将图像转换为伪彩色（模拟红外效果）
        if simulate_infrared:
            # 转为灰度图，再应用热力图伪彩色
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            frame = cv2.applyColorMap(gray, cv2.COLORMAP_JET)

        ret, buffer = cv2.imencode('.jpg', frame)
        yield (b'--frame\r\n'
               b'Content-Type: image/jpeg\r\n\r\n' + buffer.tobytes() + b'\r\n')

        # 控制帧率（约 30fps）
        time.sleep(0.033)


# 可见光视频流端点（根据 cam_id 选择对应摄像头索引）
@app.get("/video/visible/{cam_id}")
async def visible_video_feed(cam_id: str):
    camera_index = CAMERA_MAPPING.get(cam_id, 0)  # 默认使用索引0
    return StreamingResponse(
        generate_video_stream(camera_index, simulate_infrared=False),
        media_type="multipart/x-mixed-replace; boundary=frame"
    )


# 红外视频流端点（根据 cam_id 选择对应摄像头索引，并可选择是否模拟红外效果）
@app.get("/video/infrared/{cam_id}")
async def infrared_video_feed(cam_id: str):
    camera_index = CAMERA_MAPPING.get(cam_id, 0)
    # 如果实际有独立的红外摄像头，将 simulate_infrared=False；否则可以设为 True 来模拟红外风格
    return StreamingResponse(
        generate_video_stream(camera_index, simulate_infrared=False),
        media_type="multipart/x-mixed-replace; boundary=frame"
    )

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="127.0.0.1", port=8001, reload=True)

     