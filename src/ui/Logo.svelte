<!-- The app icon's flat cut (public/favicon.svg), inline so exported HTML files need no network. -->
<script lang="ts">
  let { size = 28 }: { size?: number } = $props()
</script>

<svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true">
  <rect width="512" height="512" rx="114" fill="#16171B" />
  <rect x="184" y="56" width="272" height="272" rx="48" fill="#D06A47" />
  <rect x="118" y="108" width="288" height="288" rx="50" fill="#FFCB42" />
  <rect x="56" y="164" width="292" height="292" rx="50" fill="#fff" />
  <rect x="112" y="332" width="180" height="68" rx="34" fill="#FFD84E" />
</svg>
