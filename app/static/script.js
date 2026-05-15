// ==================== 全局数据存储 ====================
let visibleCams = [];
let infraredCams = [];
let thresholds = {};
let socket = null;

// 建立 WebSocket 连接
function connectWebSocket() {
    const wsUrl = `ws://${window.location.host}/ws/data`;
    socket = new WebSocket(wsUrl);
    socket.onopen = () => {
        console.log("WebSocket 已连接");
    };
    socket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        // 更新全局数据
        visibleCams = data.visible;
        infraredCams = data.infrared;
        thresholds = data.thresholds;
        // 刷新当前面板
        renderCurrentPanel();
    };
    socket.onerror = (err) => {
        console.error("WebSocket 错误:", err);
    };
    socket.onclose = () => {
        console.log("WebSocket 断开，3秒后重连...");
        setTimeout(connectWebSocket, 3000);
    };
}

//// ==================== API 调用函数 ====================
//async function loadConfig() {
//    try {
//        const res = await fetch('/api/thresholds');
//        thresholds = await res.json();
//    } catch (err) {
//        console.error('加载阈值失败:', err);
//    }
//}
//
//async function loadVisibleData() {
//    try {
//        const res = await fetch('/api/visible/cameras');
//        visibleCams = await res.json();
//    } catch (err) {
//        console.error('加载可见光数据失败:', err);
//    }
//}
//
//async function loadInfraredData() {
//    try {
//        const res = await fetch('/api/infrared/cameras');
//        infraredCams = await res.json();
//    } catch (err) {
//        console.error('加载红外数据失败:', err);
//    }
//}
//
//async function loadAllData() {
//    await Promise.all([loadConfig(), loadVisibleData(), loadInfraredData()]);
//}

// ==================== 辅助函数 ====================
function isLuminanceOutOfRange(lum) {
    if (!thresholds.luminanceMin || !thresholds.luminanceMax) return false;
    return lum < thresholds.luminanceMin || lum > thresholds.luminanceMax;
}

function isTempOutOfRange(maxTemp) {
    if (!thresholds.tempMaxLimit) return false;
    return maxTemp > thresholds.tempMaxLimit;
}

function getSystemWarningStatus() {
    let warningList = [];
    let hasWarning = false;
    visibleCams.forEach(cam => {
        if (isLuminanceOutOfRange(cam.avgLuminance)) {
            hasWarning = true;
            warningList.push(`可见光 ${cam.name} 亮度异常 (${cam.avgLuminance})，标准范围 ${thresholds.luminanceMin}~${thresholds.luminanceMax}`);
        }
    });
    infraredCams.forEach(cam => {
        if (isTempOutOfRange(cam.maxTemp)) {
            hasWarning = true;
            warningList.push(`红外 ${cam.name} 最高温度超标 (${cam.maxTemp}°C > ${thresholds.tempMaxLimit}°C)`);
        }
    });
    return { hasWarning, warningList };
}

// ==================== 渲染函数 ====================
async function renderVisiblePanel() {
    let html = `
        <div class="card">
            <div class="section-title"><i class="fas fa-microchip"></i> 可见光智能识别引擎</div>
            <div class="algorithm-zone">
                <span><i class="fas fa-brain"></i> <strong>YOLO-v8 实时检测算法</strong> | 状态: 在线运行中</span>
                <span><i class="fas fa-chart-simple"></i> 目标识别置信度 >0.75 动态标注</span>
                <span class="badge"><i class="fas fa-sync-alt"></i> 帧率 30fps</span>
            </div>
        </div>
        <div class="card">
            <div class="section-title"><i class="fas fa-camera"></i> 可见光实时监控阵列</div>
            <div class="grid-cameras">
    `;
    visibleCams.forEach(cam => {
        html += `
            <div class="camera-card">
                <div class="video-placeholder">
                    <img src="/video/visible/${cam.id}" style="width:100%; height:100%; object-fit: cover;" alt="视频流">
                    <div class="cam-label">${cam.name} | ${cam.id}</div>
                </div>
                <div class="recognition-text">
                    <i class="fas fa-tag"></i> 识别结果: ${cam.objects}<br>
                    <i class="fas fa-sun"></i> 平均亮度: <strong>${cam.avgLuminance.toFixed(1)}</strong> cd/m² &nbsp;
                    <span style="color:${isLuminanceOutOfRange(cam.avgLuminance) ? '#ff8888' : '#a0ffa0'}">${isLuminanceOutOfRange(cam.avgLuminance) ? '⚠️ 亮度偏离阈值' : '✓ 亮度正常'}</span>
                </div>
            </div>
        `;
    });
    html += `</div></div>`;
    html += `<div class="card"><div class="section-title"><i class="fas fa-chart-line"></i> 动态特征提取</div><div style="display:flex; gap:16px; flex-wrap:wrap;"><span><i class="fas fa-chart-bar"></i> 实时亮度直方图模拟</span><span><i class="fas fa-microphone"></i> 声纹联动模块 (预留)</span><span><i class="fas fa-database"></i> 数据流: 边缘计算节点</span></div></div>`;
    return html;
}

async function renderInfraredPanel() {
    let html = `
        <div class="card">
            <div class="section-title"><i class="fas fa-fire"></i> 红外温度融合算法引擎</div>
            <div class="algorithm-zone">
                <span><i class="fas fa-temperature-high"></i> <strong>多光谱融合算法 v2.4</strong> | 状态: 主动融合</span>
                <span><i class="fas fa-chart-line"></i> 伪彩色映射: 铁红/彩虹可调</span>
                <span><i class="fas fa-sliders-h"></i> 发射率补偿: 0.96</span>
            </div>
        </div>
        <div class="card">
            <div class="section-title"><i class="fas fa-thermometer-half"></i> 原始红外热像窗口</div>
            <div class="grid-cameras">
    `;
    infraredCams.forEach(cam => {
        const tempStatus = isTempOutOfRange(cam.maxTemp) ? '🔴 超温警报' : '🟢 温度正常';
        html += `
            <div class="camera-card">
                <div class="video-placeholder" style="background: #0b0f17;">
                    <img src="/video/infrared/${cam.id}" style="width:100%; height:100%; object-fit: cover;" alt="视频流">
                    <div class="cam-label">${cam.name} | ${cam.id}</div>
                </div>
                <div class="recognition-text">
                    <i class="fas fa-temperature-arrow-up"></i> 最高温: <strong style="color:#ffaa66;">${cam.maxTemp}°C</strong> &nbsp;| 最低温: ${cam.minTemp}°C &nbsp;| 平均: ${cam.avgTemp}°C<br>
                    <i class="fas fa-chart-simple"></i> 区域分析: ${cam.anomaly} &nbsp; ${tempStatus}
                </div>
            </div>
        `;
    });
    html += `</div>`;
    html += `
        <div class="fusion-window">
            <div style="display:flex; align-items:center; gap:12px; margin-bottom:12px;">
                <i class="fas fa-object-group" style="font-size:28px; color:#0ff;"></i>
                <span style="font-weight:700; font-size:1.2rem;">全景融合监控窗口</span>
                <span class="badge">多源拼接算法</span>
            </div>
            <div style="background:#021018; border-radius:24px; height:200px; display:flex; align-items:center; justify-content:center; flex-direction:column; border:1px solid #0ff8;">
                <i class="fas fa-chalkboard-user" style="font-size:48px; opacity:0.7;"></i>
                <span style="margin-top:12px;">红外全景拼接融合视图 | 基于SIFT特征匹配 + 温度场叠加</span>
                <span style="font-size:12px; margin-top:8px;">融合区域温度范围: 26.2°C ~ 47.5°C  热点追踪中</span>
            </div>
            <div style="margin-top:12px; display: flex; justify-content: space-between; font-size:0.75rem;">
                <span>🔥 最高温点: 东区管道 47.2°C</span>
                <span>❄️ 最低温区: 进风口 25.8°C</span>
                <span><i class="fas fa-chart-line"></i> 等温线叠加已启用</span>
            </div>
        </div>
    `;
    return html;
}

async function renderSystemPanel() {

    let allCams = [
        ...visibleCams.map(cam => ({ type: 'visible', data: cam, label: cam.name })),
        ...infraredCams.map(cam => ({ type: 'ir', data: cam, label: cam.name }))
    ];
    let thumbnailsHtml = `<div class="card"><div class="section-title"><i class="fas fa-window-maximize"></i> 原始影像监控阵列</div>
    <div class="grid-cameras" style="grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));">`;
    allCams.forEach(cam => {
        if (cam.type === 'visible') {
            thumbnailsHtml += `
                <div class="camera-card" style="background:#07121f;">
                    <div class="video-placeholder" style="height:140px;"><i class="fas fa-camera"></i><div class="cam-label">${cam.label}</div></div>
                    <div class="recognition-text" style="font-size:0.7rem;">亮度: ${cam.data.avgLuminance} | ${cam.data.objects.substring(0,30)}</div>
                </div>
            `;
        } else {
            thumbnailsHtml += `
                <div class="camera-card" style="background:#07121f;">
                    <div class="video-placeholder" style="height:140px;"><i class="fas fa-thermal-half"></i><div class="cam-label">${cam.label}</div></div>
                    <div class="recognition-text" style="font-size:0.7rem;">最高温: ${cam.data.maxTemp}°C | 平均: ${cam.data.avgTemp}°C</div>
                </div>
            `;
        }
    });
    thumbnailsHtml += `</div></div>`;

    let textInfoHtml = `<div class="card"><div class="section-title"><i class="fas fa-table-list"></i> 实时识别数据详情</div>`;
    textInfoHtml += `<div style="margin-bottom:28px;"><h3 style="color:#0ff; margin-bottom:14px;"><i class="fas fa-sun"></i> 可见光监控数据</h3>`;
    textInfoHtml += `<div style="background:#07121f; border-radius:20px; overflow:hidden;"><table style="width:100%; border-collapse:collapse;">
        <thead><tr style="background:#0a2a3a;"><th>摄像头ID</th><th>平均亮度(cd/m²)</th><th>识别内容</th><th>状态</th></tr></thead><tbody>`;
    visibleCams.forEach(cam => {
        const isOut = isLuminanceOutOfRange(cam.avgLuminance);
        textInfoHtml += `<tr style="border-bottom:1px solid #2a3a55;">
            <td style="padding:12px;">${cam.name}</td>
            <td style="padding:12px; font-weight:600;">${cam.avgLuminance.toFixed(1)}</td>
            <td style="padding:12px; font-size:0.8rem;">${cam.objects}</td>
            <td style="padding:12px; color:${isOut ? '#ff8888' : '#8eff9e'};">${isOut ? '⚠️ 亮度越限' : '✓ 正常'}</td>
        </tr>`;
    });
    textInfoHtml += `</tbody></table></div></div>`;

    textInfoHtml += `<div><h3 style="color:#ff9944; margin-bottom:14px; margin-top:10px;"><i class="fas fa-fire"></i> 红外热像数据</h3>`;
    textInfoHtml += `<div style="background:#07121f; border-radius:20px; overflow:hidden;"><table style="width:100%; border-collapse:collapse;">
        <thead><tr style="background:#3a2a1a;"><th>摄像头ID</th><th>最高温(°C)</th><th>最低温(°C)</th><th>平均温度</th><th>状态</th></tr></thead><tbody>`;
    infraredCams.forEach(cam => {
        const tempExceed = isTempOutOfRange(cam.maxTemp);
        textInfoHtml += `<tr style="border-bottom:1px solid #3a3a2a;">
            <td style="padding:12px;">${cam.name}</td>
            <td style="padding:12px; font-weight:bold; color:#ff9966;">${cam.maxTemp}°C</td>
            <td style="padding:12px;">${cam.minTemp}°C</td>
            <td style="padding:12px;">${cam.avgTemp}°C</td>
            <td style="padding:12px; color:${tempExceed ? '#ff8888' : '#8eff9e'};">${tempExceed ? '🔥 高温超阈值' : '✅ 正常范围'}</td>
        </tr>`;
    });
    textInfoHtml += `</tbody></table></div></div></div>`;

    const status = getSystemWarningStatus();
    let warningHtml = `<div class="card"><div class="section-title"><i class="fas fa-shield-virus"></i> 诊断与阈值比对</div>`;
    if (status.hasWarning) {
        warningHtml += `<div class="warning-area warning-red">
            <i class="fas fa-exclamation-triangle" style="font-size:1.8rem; margin-right:12px;"></i>
            <strong>⚠️ 系统警告 | 以下数据超出标准范围</strong><br>
            <ul style="margin-top:12px; margin-left:20px;">`;
        status.warningList.forEach(w => {
            warningHtml += `<li>${w}</li>`;
        });
        warningHtml += `</ul><div style="margin-top:12px;">❗ 请立即检查对应传感器或环境参数，建议校准阈值或检修设备。</div>
        </div>`;
    } else {
        warningHtml += `<div class="warning-area warning-green">
            <i class="fas fa-check-circle" style="font-size:1.8rem; margin-right:12px;"></i>
            <strong>✅ 系统正常</strong><br>
            所有监控指标均在预设标准范围内（亮度:${thresholds.luminanceMin}-${thresholds.luminanceMax} cd/m²，红外最高温 ≤ ${thresholds.tempMaxLimit}°C）<br>
            设备运转稳定，无异常告警。
        </div>`;
    }
    warningHtml += `<div style="margin-top:14px; background:#071828; border-radius:16px; padding:12px;">
        <i class="fas fa-chart-simple"></i> 当前标准阈值: 可见光亮度范围 [${thresholds.luminanceMin}, ${thresholds.luminanceMax}] &nbsp;&nbsp; 红外温度上限 ${thresholds.tempMaxLimit}°C
    </div></div>`;
    return thumbnailsHtml + textInfoHtml + warningHtml;
}

// ==================== 面板切换 ====================
let currentPanel = "visible";

async function renderCurrentPanel() {
    const container = document.getElementById("mainContent");
    if (!container) return;
    let content = "";
    if (currentPanel === "visible") {
        content = await renderVisiblePanel();
    } else if (currentPanel === "infrared") {
        content = await renderInfraredPanel();
    } else if (currentPanel === "system") {
        content = await renderSystemPanel();
    }
    container.innerHTML = content;
}

function bindNavEvents() {
    const btns = document.querySelectorAll(".nav-btn");
    btns.forEach(btn => {
        btn.addEventListener("click", async (e) => {
            const panel = btn.getAttribute("data-panel");
            if (panel === "visible") currentPanel = "visible";
            else if (panel === "infrared") currentPanel = "infrared";
            else if (panel === "system") currentPanel = "system";
            btns.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            await renderCurrentPanel();
        });
    });
}

async function init() {
    bindNavEvents();
    connectWebSocket();  // 建立 WebSocket 连接，数据实时推送
    // 初始渲染会等待第一次 WebSocket 消息触发
    console.log("系统已启动，动态数据从后端获取");
}

init();