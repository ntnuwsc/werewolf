# 手冊樣式編譯

index.html 的樣式（Tailwind）已經事先編譯，內嵌在 `<style id="tw-css">` 的 `/*TW-START*/ … /*TW-END*/` 之間。
這個資料夾開頭是底線，GitHub Pages 不會公開它。

## 什麼時候要重新編譯
改 index.html 時，如果加了**原本沒用過的 Tailwind class**（例如新的顏色、間距），要重新編譯，否則新 class 不會有樣式。
只改文字、版型、角色資料，不用重新編譯。

## 怎麼編譯
```
cd _build
npm install      # 第一次才需要
node build.js
```

## 主題
顏色全部是 CSS 變數，三種主題只換變數值，設定在 build.js：
- 深色（預設）：Tailwind 原本的顏色
- 護眼灰：灰階換成中性灰，對比稍低（和工具箱、輔助程式一致）
- 淺色：深色背景的色階反過來；500、600 維持，實心彩色按鈕的字固定白色
