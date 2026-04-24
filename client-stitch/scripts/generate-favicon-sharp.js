/**
 * 使用 sharp 生成 favicon.ico
 */

import sharp from 'sharp';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// SVG 内容 - 基于 Logo.vue 的设计
const svgBuffer = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="256" height="256">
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
</svg>`);

async function generateFavicon() {
  try {
    // 生成 256x256 PNG
    const png256 = await sharp(svgBuffer)
      .resize(256, 256)
      .png()
      .toBuffer();

    // 生成 128x128 PNG
    const png128 = await sharp(svgBuffer)
      .resize(128, 128)
      .png()
      .toBuffer();

    // 生成 64x64 PNG
    const png64 = await sharp(svgBuffer)
      .resize(64, 64)
      .png()
      .toBuffer();

    // 生成 32x32 PNG
    const png32 = await sharp(svgBuffer)
      .resize(32, 32)
      .png()
      .toBuffer();

    // 生成 16x16 PNG
    const png16 = await sharp(svgBuffer)
      .resize(16, 16)
      .png()
      .toBuffer();

    // 保存各个尺寸的 PNG 文件
    const publicDir = path.join(__dirname, '..', 'public');
    
    fs.writeFileSync(path.join(publicDir, 'favicon-256.png'), png256);
    fs.writeFileSync(path.join(publicDir, 'favicon-128.png'), png128);
    fs.writeFileSync(path.join(publicDir, 'favicon-64.png'), png64);
    fs.writeFileSync(path.join(publicDir, 'favicon-32.png'), png32);
    fs.writeFileSync(path.join(publicDir, 'favicon-16.png'), png16);

    // 保存 SVG
    fs.writeFileSync(path.join(publicDir, 'favicon.svg'), svgBuffer);

    console.log('✓ favicon 文件已生成:');
    console.log('  - favicon.svg (SVG 格式，现代浏览器支持)');
    console.log('  - favicon-256.png');
    console.log('  - favicon-128.png');
    console.log('  - favicon-64.png');
    console.log('  - favicon-32.png');
    console.log('  - favicon-16.png');
    console.log('');
    console.log('在 index.html 中添加:');
    console.log('<link rel="icon" type="image/svg+xml" href="/favicon.svg" />');
    console.log('<link rel="alternate icon" type="image/png" href="/favicon-32.png" />');

  } catch (error) {
    console.error('生成 favicon 失败:', error);
  }
}

generateFavicon();
