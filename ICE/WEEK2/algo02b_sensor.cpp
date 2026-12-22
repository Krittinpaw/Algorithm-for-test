
#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int main() {
    
    long long N, S;
    int Q;
    cin >> N >> S >> Q;

    // เก็บช่วงของแต่ละคำถาม
    vector<long long> startPosition(Q);
    vector<long long> endPosition(Q);

    // เก็บค่าต่ำสุดของแต่ละคำถาม
    vector<long long> answer(Q, 2147483647LL);

    // รับข้อมูลช่วงคำถาม
    for (int i = 0; i < Q; i++) {
        cin >> startPosition[i] >> endPosition[i];
    }

    // กำหนดค่าเริ่มต้น
    long long currentValue = S;

    // สร้างตัวเลขตั้งแต่ตำแหน่งที่ 1 ถึง N
    for (long long position = 1; position <= N; position++) {

        // ตรวจสอบทุกคำถาม
        for (int i = 0; i < Q; i++) {

            if (position >= startPosition[i] &&
             position <= endPosition[i]) {

                // หาค่าที่น้อยที่สุด
                answer[i] = min(answer[i], currentValue);
            }
        }

        // คำนวณค่าตัวเลขถัดไป
        currentValue = (currentValue * 48271) % 2147483647LL;
    }

    // แสดงคำตอบ
    for (int i = 0; i < Q; i++) {
        cout << answer[i] << "\n";
    }

    return 0;
}
