/**
 * Canonical editing tool definitions shared across Dashboard Quick Tools and UploadDropzone (DISC-04).
 */
export const DASHBOARD_TOOLS = [
  {
    key: 'bg',
    title: 'Remove Background',
    sidebarLabel: 'AI Background Remover',
    description: 'AI subject cutout',
    icon: 'layers_clear',
  },
  {
    key: 'resize',
    title: 'Resize Image',
    sidebarLabel: 'Resize Image',
    description: 'Custom & preset sizes',
    icon: 'aspect_ratio',
  },
  {
    key: 'compress',
    title: 'Compress Image',
    sidebarLabel: 'Compress Image',
    description: 'Shrink file weight',
    icon: 'compress',
  },
  {
    key: 'filters',
    title: 'Apply Filters',
    sidebarLabel: 'Image Filters',
    description: 'Color & tone presets',
    icon: 'tune',
  },
  {
    key: 'convert',
    title: 'Convert Format',
    sidebarLabel: 'Format Converter',
    description: 'JPG, PNG, WEBP',
    icon: 'transform',
  },
];

export const TOOL_BY_KEY = Object.fromEntries(DASHBOARD_TOOLS.map((tool) => [tool.key, tool]));
