from fastapi import APIRouter
from typing import List, Dict, Any
import random
from datetime import datetime
import cv2

router = APIRouter()

# 模拟可见光摄像头数据
def generate_visible_cams():
    return [
        {
            "id": "VIS-CAM-01",
            "name": "可见光 · 东区主摄",
            "avgLuminance": round(random.uniform(90, 170), 1),
            "objects": "行人(0.92) 车辆(0.88) 标志牌(0.76)"
        },
        {
            "id": "VIS-CAM-02",
            "name": "可见光 · 西区广角",
            "avgLuminance": round(random.uniform(70, 160), 1),
            "objects": "自行车(0.79) 行人(0.65) 摩托车(0.83)"
        }
    ]

# 模拟红外摄像头数据
def generate_infrared_cams():
    return [
        {
            "id": "IR-CAM-01",
            "name": "红外热像 · 引擎工位",
            "maxTemp": round(random.uniform(38, 52), 1),
            "minTemp": round(random.uniform(25, 35), 1),
            "avgTemp": round(random.uniform(32, 45), 1),
            "anomaly": "高温预警区域" if random.random() > 0.7 else "正常范围"
        },
        {
            "id": "IR-CAM-02",
            "name": "红外热像 · 排气管道",
            "maxTemp": round(random.uniform(30, 42), 1),
            "minTemp": round(random.uniform(22, 30), 1),
            "avgTemp": round(random.uniform(28, 38), 1),
            "anomaly": "正常范围"
        }
    ]

 # 模拟阈值数据
def get_thresholds_sync():
    return {
        "luminanceMin": 80,
        "luminanceMax": 180,
        "tempMaxLimit": 55.0
    }
# VISIBLE_CAMERAS_CONFIG = [
#     {"id": "VIS-CAM-01", "name": "可见光 · 东区主摄", "index": 0},
#     {"id": "VIS-CAM-02", "name": "可见光 · 西区广角", "index": 1},
# ]
#
# INFRARED_CAMERAS_CONFIG = [
#     {"id": "IR-CAM-01", "name": "红外热像 · 引擎工位", "index": 2},
#     {"id": "IR-CAM-02", "name": "红外热像 · 排气管道", "index": 3},
# ]
#
# def is_camera_available(index: int) -> bool:
#     """检测指定索引的摄像头是否可以打开并读取一帧"""
#     cap = cv2.VideoCapture(index, cv2.CAP_DSHOW)  # Windows 使用 DSHOW，Linux 可省略
#     if not cap.isOpened():
#         return False
#     ret, _ = cap.read()
#     cap.release()
#     return ret
#
# def generate_visible_cams():
#     """只返回实际可用的可见光摄像头"""
#     available = []
#     for cam in VISIBLE_CAMERAS_CONFIG:
#         if is_camera_available(cam["index"]):
#             available.append({
#                 "id": cam["id"],
#                 "name": cam["name"],
#                 "avgLuminance": round(random.uniform(90, 170), 1),
#                 "objects": "行人(0.92) 车辆(0.88) 标志牌(0.76)"
#             })
#     return available
#
# def generate_infrared_cams():
#     """只返回实际可用的红外摄像头（真实红外设备）"""
#     available = []
#     for cam in INFRARED_CAMERAS_CONFIG:
#         if is_camera_available(cam["index"]):
#             # 真实红外摄像头数据（温度等需要从设备读取，这里模拟）
#             available.append({
#                 "id": cam["id"],
#                 "name": cam["name"],
#                 "maxTemp": round(random.uniform(38, 52), 1),
#                 "minTemp": round(random.uniform(25, 35), 1),
#                 "avgTemp": round(random.uniform(32, 45), 1),
#                 "anomaly": "高温预警区域" if random.random() > 0.7 else "正常范围"
#             })
#     return available
#
# def get_thresholds_sync():
#     return {
#         "luminanceMin": 80,
#         "luminanceMax": 180,
#         "tempMaxLimit": 40.0
#     }

@router.get("/visible/cameras")
async def get_visible_cameras():
    return generate_visible_cams()

@router.get("/infrared/cameras")
async def get_infrared_cameras():
    return generate_infrared_cams()

@router.get("/thresholds")
async def get_thresholds():
    return get_thresholds_sync()

# 可扩展：接收阈值修改（POST）
@router.post("/thresholds")
async def update_thresholds(data: dict):
    # 更新逻辑（例如保存到文件或数据库）
    return {"status": "ok"}