import type { StationLayerId, StationPartId } from '../models/stationLayers';
import type { Bilingual } from './translate';

/* Copy for the 3D station page (station.html). Staff-facing, so Arabic and English only. */

export const STATION_UI = {
  pageTitle: { ar: 'مكونات محطة الفحص', en: 'Inside the screening station' },
  layerCount: { ar: 'الطبقة {n} من {total}', en: 'Layer {n} of {total}' },
  layerList: { ar: 'طبقات المحطة', en: 'Station layers' },
  partsTitle: { ar: 'المكونات', en: 'Parts' },
  backToAll: { ar: 'كل الطبقات', en: 'All layers' },
  previous: { ar: 'الطبقة الأعلى', en: 'Layer above' },
  next: { ar: 'الطبقة الأسفل', en: 'Layer below' },
  layers: { ar: 'الطبقات', en: 'Layers' },
  assembled: { ar: 'مجمّعة', en: 'Assembled' },
  openApp: { ar: 'تطبيق الفحص', en: 'Screening app' },
  language: { ar: 'اللغة', en: 'Language' },
  view: { ar: 'طريقة العرض', en: 'View' },
  hint: {
    ar: 'اسحب للتدوير · مرّر للتكبير · اضغط على طبقة',
    en: 'Drag to rotate · scroll to zoom · tap a layer',
  },
  loading: { ar: 'جارٍ تحميل النموذج ثلاثي الأبعاد…', en: 'Loading the 3D model…' },
  noWebgl: {
    ar: 'هذا المتصفح لا يدعم WebGL، لذلك لا يمكن عرض النموذج ثلاثي الأبعاد.',
    en: "This browser doesn't support WebGL, so the 3D model can't be shown.",
  },
} as const satisfies Record<string, Bilingual>;

export interface StationLayerCopy {
  readonly name: Bilingual;
  readonly detail: Bilingual;
}

export const STATION_LAYER_COPY: Readonly<Record<StationLayerId, StationLayerCopy>> = {
  topGlass: {
    name: { ar: 'سطح شفاف', en: 'Transparent top' },
    detail: {
      ar: 'السطح الذي يقف عليه الحاج. ترشده علامتا القدمين إلى مكان كل قدم، وترى الكاميرات باطن القدم من خلاله.',
      en: 'The surface the pilgrim stands on. Two foot outlines show where each foot goes, and the cameras see the soles through it.',
    },
  },
  cameras: {
    name: { ar: 'طبقة الكاميرات', en: 'Camera layer' },
    detail: {
      ar: 'إطار معدني يحمل كاميرا حرارية (MLX) وكاميرا ESP32 موجّهتين نحو باطن القدم.',
      en: 'A metal tray holding a thermal camera (MLX) and an ESP32 camera, both facing up at the soles.',
    },
  },
  insulation: {
    name: { ar: 'سطح عازل', en: 'Insulating layer' },
    detail: {
      ar: 'لوح مثقّب يفصل طبقة الكاميرات عن الدائرة الكهربائية أسفله.',
      en: 'A perforated plate that separates the camera layer from the circuit board below.',
    },
  },
  circuit: {
    name: { ar: 'الدائرة الكهربائية', en: 'Circuit board' },
    detail: {
      ar: 'يقرأ متحكم ESP32 المستشعرات ويرسل القراءات إلى الشاشة، وتزوّد البطاريات المحطة بالطاقة.',
      en: 'An ESP32 microcontroller reads the sensors and sends the readings to the screen. The battery pack powers the station.',
    },
  },
  innerFrame: {
    name: { ar: 'هيكل داخلي', en: 'Inner frame' },
    detail: {
      ar: 'حاضنة تثبّت الدائرة الكهربائية والطبقات التي فوقها في مكانها.',
      en: 'A tray that holds the circuit board and the layers above it in place.',
    },
  },
  supports: {
    name: { ar: 'دعامات', en: 'Supports' },
    detail: {
      ar: 'شبكة صلبة تنقل وزن الحاج إلى مستشعرات الضغط بالتساوي.',
      en: "A rigid grid that carries the pilgrim's weight evenly down to the pressure sensors.",
    },
  },
  pressureSensors: {
    name: { ar: 'مستشعرات الضغط', en: 'Pressure sensors' },
    detail: {
      ar: '8 مستشعرات FSR402، أربعة تحت كل قدم: إبهام القدم، ومقدمة القدم الداخلية والخارجية، والكعب.',
      en: '8 FSR402 sensors, 4 under each foot: big toe, inner forefoot, outer forefoot and heel.',
    },
  },
  outerShell: {
    name: { ar: 'هيكل خارجي', en: 'Outer shell' },
    detail: {
      ar: 'مصنوع من بلاستيك ABS، وهو مادة عازلة ومقاومة للظروف الخارجية.',
      en: 'Made of ABS plastic, an insulating material that stands up to outdoor conditions.',
    },
  },
};

export const STATION_PART_COPY: Readonly<Record<StationPartId, StationLayerCopy>> = {
  mlxCamera: {
    name: { ar: 'كاميرا MLX', en: 'MLX camera' },
    detail: {
      ar: 'كاميرا حرارية تقيس حرارة باطن القدم لتحديد المناطق الأدفأ من غيرها.',
      en: 'A thermal camera that measures sole temperature to find areas warmer than the rest.',
    },
  },
  esp32Camera: {
    name: { ar: 'كاميرا ESP-32', en: 'ESP32 camera' },
    detail: {
      ar: 'كاميرا ملونة صغيرة تلتقط صورة لباطن القدم.',
      en: 'A small colour camera that takes a picture of the sole.',
    },
  },
};
