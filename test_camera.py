import cv2

# 尝试打开摄像头，0 通常代表第一个 USB 摄像头或内置摄像头
# cap = cv2.VideoCapture(0)
#
# if not cap.isOpened():
#     print("错误：无法打开摄像头，请检查：")
#     print("  - 摄像头驱动是否正常安装")
#     print("  - 摄像头是否被其他程序占用")
#     print("  - 索引号是否正确（尝试 0, 1, 2...）")
#     exit(1)
#
# print("摄像头已成功打开，按 'q' 键退出预览")
#
#
# while True:
#     ret, frame = cap.read()
#     if not ret:
#         print("无法读取视频帧")
#         break
#
#     cv2.imshow("Camera Test", frame)
#     if cv2.waitKey(1) & 0xFF == ord('q'):
#         break
#
# cap.release()
# cv2.destroyAllWindows()

for i in range(5):  # 测试索引 0~4
    cap = cv2.VideoCapture(i)
    if cap.isOpened():
        print(f"摄像头索引 {i} 可用")
        cap.release()
    else:
        print(f"摄像头索引 {i} 不可用")