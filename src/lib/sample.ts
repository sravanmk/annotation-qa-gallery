const BASE = 'https://raw.githubusercontent.com/opencv/opencv/4.x/samples/data';

/**
 * Sample annotations on OpenCV's sample images. A couple of boxes are
 * deliberately sloppy or mislabeled so there is something to flag.
 */
export const SAMPLE_CSV = `image_url,label,left,top,right,bottom
${BASE}/fruits.jpg,orange,72,42,345,478
${BASE}/fruits.jpg,lime,322,120,512,300
${BASE}/fruits.jpg,lemon,318,248,512,480
${BASE}/fruits.jpg,kiwi,0,276,110,480
${BASE}/messi5.jpg,person,68,60,460,336
${BASE}/messi5.jpg,sports ball,336,288,388,336
${BASE}/baboon.jpg,eye,140,38,212,86
${BASE}/baboon.jpg,eye,300,32,370,82
${BASE}/baboon.jpg,nose,150,330,335,440
${BASE}/building.jpg,building,150,0,868,540
${BASE}/building.jpg,car,600,120,720,220
${BASE}/home.jpg,bird,40,180,300,380
`;
