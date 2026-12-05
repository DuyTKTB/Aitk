// Vẽ biểu đồ xu hướng điểm chuẩn (dùng Chart.js)
// Cần nhúng thư viện Chart.js trong trang chi tiết nếu muốn dùng
document.addEventListener('DOMContentLoaded', () => {
    const chartCanvas = document.getElementById('score-chart');
    if (!chartCanvas) return;

    // Dữ liệu mẫu: điểm chuẩn qua các năm
    const ctx = chartCanvas.getContext('2d');
    new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['2021', '2022', '2023', '2024', '2025'],
            datasets: [{
                label: 'Điểm chuẩn ngành Khoa học máy tính',
                data: [27.5, 28.0, 28.5, 29.0, 29.19],
                borderColor: '#0071E3',
                backgroundColor: 'rgba(0, 113, 227, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { position: 'top' },
                title: { display: true, text: 'Xu hướng điểm chuẩn qua các năm' }
            },
            scales: {
                y: { beginAtZero: false, min: 20, max: 30 }
            }
        }
    });
});