/**
 * 生成 favicon 文件
 * 基于 Logo.vue 中的 N 字母设计
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// SVG 内容 - 基于 Logo.vue 的设计
const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="256" height="256">
  <defs>
    <linearGradient id="bgGradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#1e40af"/>
      <stop offset="100%" style="stop-color:#3b82f6"/>
    </linearGradient>
  </defs>
  
  <!-- Background circle -->
  <circle cx="12" cy="12" r="11" fill="url(#bgGradient)"/>
  
  <!-- Background 'N' path (dimmed) -->
  <path 
    d="M7 4V20M7 4L17 20M17 4V20" 
    stroke="#60a5fa" 
    stroke-width="3" 
    stroke-linecap="round" 
    stroke-linejoin="round"
    opacity="0.4"
  />
  
  <!-- Active 'N' path -->
  <path 
    d="M7 20V4L17 20V4" 
    stroke="#ffffff" 
    stroke-width="2.5" 
    stroke-linecap="round" 
    stroke-linejoin="round"
  />
</svg>`;

// 保存 SVG 文件
const svgPath = path.join(__dirname, '..', 'public', 'favicon.svg');
fs.writeFileSync(svgPath, svgContent);
console.log('✓ favicon.svg 已保存到 public/favicon.svg');

// 创建 HTML 文件用于生成 PNG
const htmlContent = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Favicon Generator</title>
</head>
<body>
  <canvas id="canvas" width="256" height="256"></canvas>
  <script>
    const svg = \`${svgContent.replace(/`/g, '\\`')}\`;
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');
    
    const img = new Image();
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    
    img.onload = function() {
      ctx.drawImage(img, 0, 0, 256, 256);
      URL.revokeObjectURL(url);
      
      // 输出 base64
      console.log(canvas.toDataURL('image/png'));
    };
    img.src = url;
  </script>
</body>
</html>`;

const htmlPath = path.join(__dirname, '..', 'public', 'favicon-gen.html');
fs.writeFileSync(htmlPath, htmlContent);

console.log('');
console.log('生成说明：');
console.log('1. favicon.svg 已生成（现代浏览器支持直接使用）');
console.log('2. 如需 favicon.ico，请：');
console.log('   - 打开 public/favicon-generator.html');
console.log('   - 下载 256x256 PNG');
console.log('   - 使用 https://favicon.io/ 转换为 ICO');
console.log('');
console.log('或在 index.html 中直接使用 SVG：');
console.log('<link rel="icon" type="image/svg+xml" href="/favicon.svg" />');
