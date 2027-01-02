const paths = {
  today: <><path d="M3 17c2.5 0 2.5-2 5-2s2.5 2 5 2 2.500-2 5-2 2 1 3 1.500" /><path d="M5 12a7 7 0 0 1 14 0" /><path d="M12 2v1.500M3.500 6l1 1M20.500 6l-1 1" /></>,
  plan: <><circle cx="6" cy="5" r="2" /><circle cx="18" cy="19" r="2" /><path d="M8 5h7a3.500 3.500 0 0 1 0 7H9a3.500 3.500 0 0 0 0 7h7" /></>,
  explore: <><path d="M12 21v-9" /><path d="M12 12c-1-4-4-5-8-4 2 0 5 1 8 4ZM12 12c1-4 4-5 8-4-2 0-5 1-8 4ZM12 12c-3-2-5-1-6 2 2-1 4-2 6-2ZM12 12c3-2 5-1 6 2-2-1-4-2-6-2ZM12 12c-1-3 0-6 2-8 0 3 0 5-2 8Z" /><path d="M7 21h10" /></>,
  nearby: <><path d="M12 21s7-6 7-11.500a7 7 0 0 0-14 0C5 15 12 21 12 21Z" /><circle cx="12" cy="9.500" r="2.500" /></>,
  guide: <><path d="M4 5c3-1.500 6-1 8 1 2-2 5-2.500 8-1v14c-3-1.500-6-1-8 1-2-2-5-2.500-8-1V5Z" /><path d="M12 6v14" /></>,
  phone: <path d="M6 3h3l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3Z" />,
  route: <path d="M12 2 4 21l8-4 8 4L12 2Z" />,
  card: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M7 10h10M7 14h6" /></>,
  share: <><path d="M12 15V3M8 7l4-4 4 4" /><path d="M5 12v8h14v-8" /></>,
  plane: <path d="M21 3 3 11l6 3 3 7 9-18ZM9 14l5-5" />,
  boat: <><path d="M2 14c5 3 14 3 20-4-1 6-4 9-7 9H7c-3 0-4-2-5-5Z" /><path d="M8 14V7h6v6" /></>,
  bed: <path d="M3 19V6M3 15h18v4M21 15v-2a4 4 0 0 0-4-4H9v6" />,
  back: <path d="m15 4-8 8 8 8" />,
  scan: <><path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4" /><path d="M4 12h16" /></>,
  camera: <><path d="M4 8h3.500L9 5h6l1.500 3H20v11H4V8Z" /><circle cx="12" cy="13" r="3.500" /></>,
  image: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 16 5-5 5 5 3-3 5 5" /><circle cx="16" cy="9.500" r="1.200" /></>,
  filter: <path d="M4 6h16M7 12h10M10 18h4" />,
  chilli: <path d="M17 7c1 7-4 13-13 13 6-2 7-6 7-11 0-2 1.500-3.500 3.500-3.500S17 6 17 7ZM14.500 5.500C14.500 4 15.500 3 17.500 3" />,
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="m5 12.500 4.500 4.500L19 7.500" />,
  close: <path d="M5 5l14 14M19 5 5 19" />,
  map: <path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2V6ZM9 4v14M15 6v14" />,
  list: <path d="M8 6h13M8 12h13M8 18h13M3.500 6h.01M3.500 12h.01M3.500 18h.01" />,
  star: <path d="m12 3 2.700 5.800 6.300.7-4.700 4.200 1.300 6.300L12 16.800 6.400 20l1.300-6.300L3 9.500l6.300-.7L12 3Z" />,
  menu: <path d="M4 7h16M4 12h16M4 17h10" />,
  down: <path d="m5 9 7 7 7-7" />,
  more: <path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.500" />,
  dots: <path d="M12 5v.01M12 12v.01M12 19v.01" stroke-width="3.500" />,
  addbox: <><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M12 8.500v7M8.500 12h7" /></>,
  sound: <><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500H4Z" /><path d="M15.500 9a4.500 4.500 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" /></>,
  stop: <rect fill="currentColor" x="6" y="6" width="12" height="12" rx="1.500" />,
  lock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
}
export type IconName = keyof typeof paths

export const Icon = ({ name, size = 24, class: cls }: { name: IconName; size?: number; class?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class={cls}>
    {paths[name]}
  </svg>
)
