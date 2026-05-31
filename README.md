# 🎮 RETRO OPENMETADATA OPERATOR CONSOLE

> **OpenMetadata AI Data Discovery Console** — แผงควบคุมหน้าจอแบบ Retro Pixel-Art สไตล์คลาสสิกที่เชื่อมต่อในรูปแบบ Real-time เข้ากับระบบ OpenMetadata ของคุณ พร้อมด้วยขุมพลัง **AI Co-Pilot** จาก Gemini API ในการปลดล็อกการสืบค้นข้อมูลเชิงลึกและการวิเคราะห์ความสัมพันธ์ของสคีมาดาต้าเบส!

---

## 🌟 ฟีเจอร์เด่น (Key Features)

### 📡 1. Interactive Topology Map & Pixel Agents
* **Visual Data Flow:** หน้าแผงควบคุมหลักที่จำลองระบบโฟลว์ข้อมูลออกเป็น 4 สถานีหลัก ได้แก่ **Ingestion Deck**, **Processing Engine**, **DQ Validator**, และ **OpenMetadata Catalog**
* **Pixel Moving Agents:** ตัวการ์ตูน Pixel-Art (Agent) ที่มีชีวิตชีวา ทั้ง Ingestion Agent, Transform Agent, Quality Agent และ Cataloger Agent ที่จะเคลื่อนไหวทางกายภาพและแสดงข้อความคุยตอบโต้ (Speech Bubbles) จริงบนหน้าจอเมื่อมีงานทำงานเกิดขึ้น
* **Procedural 8-bit Audio Synthesizer:** เสียงเอฟเฟกต์สไตล์ 8-Bit (Laser, Success, Alert, Ingest Chimes) ที่ถูกสังเคราะห์แบบสดๆ ผ่าน **Web Audio API** เพิ่มความ Retro อย่างเต็มรูปแบบ

### 🤖 2. Gemini AI Co-Pilot (Natural Language Discovery)
* **Semantic Discovery:** พิมพ์คำถามเกี่ยวกับตารางข้อมูลหรือต้องการค้นหาข้อมูลด้วยภาษาธรรมชาติ (รองรับภาษาไทยอย่างสมบูรณ์แบบ เช่น *"อยากรู้ว่าตารางไหนมีคอลัมน์เก็บอีเมลและต้องเชื่อมกับตารางสินค้าอย่างไร?"*)
* **Dual Search Engine:** ระบบเบื้องหลังของ Co-Pilot จะใช้ AI วิเคราะห์และขยายคำค้นหาคู่ขนานไปกับการเรียกค้นจาก OpenMetadata เพื่อค้นหาเป้าหมายที่มีความถูกต้องสูงสุด ป้องกันปัญหาสะกดผิดหรือสับสนในชื่อฟิลด์
* **Automatic SQL & Documentation Compiler:** ระบบ AI จะทำหน้าที่สรุปโครงสร้างตารางข้อมูล สร้างตารางเปรียบเทียบคอลัมน์ และเรียบเรียงคำสั่ง **SQL JOIN** ที่ถูกต้องให้พร้อมคัดลอกไปใช้งานได้ทันที

### 🛠️ 3. Catalog Command HUD & Interactive Explorer
* **Multi-Index Discovery:** ค้นหาและกรอง Asset บน OpenMetadata ได้อย่างง่ายดาย ทั้ง **Tables**, **Topics**, **Dashboards**, และ **Pipelines**
* **Pagination Support:** ค้นหาคีย์เวิร์ดพร้อมระบบแบ่งหน้าแสดงผล (Pagination) ที่ลื่นไหลและเชื่อมโยงกับฐานข้อมูลจริง
* **Detail Slide-out Panel:** หน้าต่างย่อยที่แสดงรายละเอียดเฉพาะของตารางข้อมูลที่เลือก:
  * 📋 **Columns Schema:** ตารางแจกแจงโครงสร้างฟิลด์ ชนิดข้อมูล (Data Type) และแท็ก (Tags) พร้อมอินพุตฟิลเตอร์ค้นหาคอลัมน์ในตัว
  * 📊 **Schema Drift:** ไทม์ไลน์แสดงความเปลี่ยนแปลงและประวัติเวอร์ชันของตาราง (Version Timeline History)
  * 🟢 **Freshness & SLA:** ตรวจสอบความสดใหม่ของข้อมูล สถานะ SLA ความสำเร็จล่าสุด และวิเคราะห์ความเสียหายปลายน้ำ (**Downstream Lineage Impact Summary**) กรณีที่จะมีการแก้ไขสคีมาข้อมูล

### 💻 4. Code Generator Drawer & Governance Tools
* **Boilerplate SDK Generator:** สร้างโค้ดตัวอย่างสำหรับการดึงข้อมูลจากตารางนั้นๆ ได้ทันทีผ่านแท็บ **Python (Pandas)**, **SQL Template**, และ **Node.js (Prisma)**
* **Governance Audit:** ปุ่ม **Run Data Quality Inspect** เพื่อจำลองกระบวนการตรวจหาฟิลด์ที่เป็นข้อมูลส่วนบุคคลออโต้ (PII Auditing)
* **Tag Sync Engine:** ปุ่ม **Sync PII Tags** สำหรับยิงคำสั่ง `PATCH` อัปเดตแท็ก `PersonalData.Personal` กลับไปยัง OpenMetadata จริงแบบทันที

---

## 🛠️ สถาปัตยกรรมและเทคโนโลยี (Tech Stack)

* **Frontend:** 
  * โครงสร้าง HTML5 เชิงความหมาย (Semantic HTML) พร้อมใช้งาน Google Fonts (Inter, Outfit, Share Tech Mono)
  * Vanilla CSS ดีไซน์หรูหราทันสมัย ผสมผสาน Retro Cyberpunk / Glassmorphism ด้วย Dynamic CSS variables, CSS grid/flexbox layouts, ปรับระดับโครงสร้างหน้าต่างแบบยืดหยุ่น (Resizable Layout), และระบบแอนิเมชันเคลื่อนไหวของ Agent
  * Vanilla Javascript สำหรับการจัดการ State, Procedural Audio, การดึงข้อมูล API, และระบบอินเทอร์แอ็กทีฟ
* **Backend:** 
  * Node.js และ Express.js ทำหน้าที่เป็น **Secure Proxy Server** เพื่อเชื่อมต่อกับ OpenMetadata API และ Google Gemini API หลีกเลี่ยงข้อจำกัดเรื่อง CORS และความปลอดภัยของ Token / API Keys
* **Integrations:**
  * OpenMetadata API V1 (Search & Update API)
  * Google Gemini 2.5 Flash / 1.5 Pro REST API

---

## ⚙️ การตั้งค่าตัวแปรสภาพแวดล้อม (Environment Variables)

คัดลอกไฟล์ต้นแบบตัวแปรสภาพแวดล้อม `.env.example` ไปเป็น `.env` และเพิ่มข้อมูลเชื่อมต่อของคุณ:

```env
# ที่อยู่เซิร์ฟเวอร์ OpenMetadata ของคุณ
OPENMETADATA_HOST=http://localhost:8585
# JWT Token ที่สร้างจากฝั่งผู้ดูแลระบบของ OpenMetadata
OPENMETADATA_JWT_TOKEN=your_jwt_token_here

# Google Gemini API Key (สำหรับเรียกใช้งานฟีเจอร์ AI Co-Pilot แนะนำให้ใส่คีย์ที่เป็น v1beta)
GEMINI_API_KEY=your_gemini_api_key_here

# พอร์ตสำหรับรันเว็บเซิร์ฟเวอร์ในเครื่อง
PORT=3000
```

> [!TIP]
> **Dynamic Connection Settings:** คุณสามารถกดปุ่ม **⚙️ SETTINGS** บนมุมขวาบนของหน้าเว็บคอนโซล เพื่อแก้ไข Host, Token และ Gemini Key ผ่านบราวเซอร์ได้โดยตรง ซึ่งข้อมูลส่วนนี้จะถูกเก็บบันทึกไว้อย่างปลอดภัยใน `LocalStorage` ของบราวเซอร์เพื่อความสะดวกสูงสุด

---

## 🚀 วิธีการติดตั้งและการเริ่มใช้งาน (Installation & Quick Start)

### ความต้องการของระบบ (Prerequisites)
* **Node.js:** เวอร์ชัน `>= 18.0.0` ขึ้นไป

### ขั้นตอนการรันระบบ

1. **โคลนและเข้าไปยังโฟลเดอร์โปรเจกต์:**
   ```bash
   cd mydev-openmetadata-agent-ui
   ```

2. **ติดตั้ง Dependencies:**
   ```bash
   npm install
   ```

3. **คัดลอกและตั้งค่า Environment Variables:**
   ```bash
   cp .env.example .env
   ```
   *(แก้ไขคีย์การเชื่อมต่อภายในไฟล์ `.env` ตามสภาพแวดล้อมจริงของคุณ)*

4. **เริ่มรันโปรเจกต์ในโหมดพัฒนา (Development Mode):**
   ```bash
   npm run dev
   ```

5. **เปิดเว็บบราวเซอร์ใช้งานคอนโซล:**
   ลิงก์ใช้งาน: **[http://localhost:3000](http://localhost:3000)**

---

## 📁 โครงสร้างโปรเจกต์ (Project Structure)

```text
mydev-openmetadata-agent-ui/
├── public/                 # โฟลเดอร์หน้าบ้าน (Frontend Assets)
│   ├── index.html          # โครงร่างหน้าเว็บคอนโซลหลัก
│   ├── style.css           # สไตล์สไตล์ชีท (Retro Cyberpunk, HUD Layouts)
│   └── app.js              # ตรรกะฝั่งบราวเซอร์ (State, Audio, Agent Animations, API handlers)
├── .env.example            # ไฟล์ต้นแบบตัวแปรสภาพแวดล้อม
├── Dockerfile              # ไฟล์สำหรับบิลด์และรันผ่าน Docker Container
├── package.json            # ไฟล์ควบคุม Dependencies และ Scripts
├── server.js               # เซิร์ฟเวอร์พร็อกซีหลัก (Express backend proxy)
└── README.md               # เอกสารคู่มือคำแนะนำนี้
```

---

## 🛡️ นโยบายการตรวจสอบสิทธิ์การใช้งาน (Security Notice)

ระบบนี้เชื่อมโยงข้อมูลแบบสตรีมมิ่งผ่าน Node.js proxy server:
* สิทธิ์การใช้งานและการตั้งค่าคีย์ API Key ทั้งหมดที่บันทึกผ่านทางหน้ากากอินเทอร์เฟซ (Settings HUD) จะเก็บอยู่บนระบบ `LocalStorage` ภายในคอมพิวเตอร์ของคุณเท่านั้น จะไม่มีการนำไปบันทึกบน Server กลางอื่นใดนอกจากเครื่อง Localhost
* สำหรับการข้ามปัญหาใบรับรองความปลอดภัยเครือข่ายภายในองค์กร (Self-signed Certificates) ระบบมีการตั้งค่าปิดการตรวจสอบ SSL ชั่วคราวผ่าน `NODE_TLS_REJECT_UNAUTHORIZED = '0'` สำหรับใช้งานภายใน Private Development Network เท่านั้น

---

## 🤝 ร่วมสนับสนุนและให้ความคิดเห็น
โปรเจกต์นี้ถูกออกแบบและจัดทำระบบขึ้นโดยความร่วมมือระหว่างนักพัฒนาและ **Antigravity Metadata Agent** เพื่อเปลี่ยนแนวคิดการจัดการ Catalog ข้อมูลที่ซับซ้อนและน่าเบื่อ ให้มีความสนุกสนาน เข้าใจง่าย และล้ำสมัยด้วยขุมพลังปัญญาประดิษฐ์ หากคุณมีคำแนะนำหรือข้อเสนอแนะเพิ่มเติม สามารถเพิ่ม Issue เข้ามาพูดคุยกันได้เลย! 👾✨