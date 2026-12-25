#!/bin/sh
# all pictures of the café: about two minutes. Before it: node render/cast.js
cd "$(dirname "$0")/.."; N=${N:-40}; L="exp=1.12&fov=29&x=.62&oy=.12&sign=1.32,1.53&sw=.5"; P="exp=1.12&fov=38&oy=.07"
node render/render.mjs art/tony-l.webp 2200 1550 tony $N "$L" & node render/render.mjs art/duo-l.webp 2200 1550 tony,sam $N "$L" & node render/render.mjs art/room-l.webp 2200 1550 "" $N "$L&sign=9,1" & wait
node render/render.mjs art/tony-p.webp 1550 2200 tony $N "$P&x=.36&sign=9,1" & node render/render.mjs art/duo-p.webp 1550 2200 tony,sam $N "$P&x=.10&sign=.13,1.36&sw=.27" & node render/render.mjs art/room-p.webp 1550 2200 "" $N "$P&x=.36&sign=9,1" & wait
