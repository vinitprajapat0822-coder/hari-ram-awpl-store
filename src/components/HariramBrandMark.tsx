type Props = { className?: string };

export default function HariramBrandMark({ className = "" }: Props) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      data-testid="hariram-brand-mark"
      className={"hariram-brand-emblem " + className}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M50 6 89 28.5v43L50 94 11 71.5v-43L50 6Z" fill="#53DECF" />
      <path d="M50 13 82 31.5v37L50 87 18 68.5v-37L50 13Z" fill="#142631" />
      <path d="m27 24 16 9v34l-16 9V24Z" fill="#C1FFF6" />
      <path d="m73 24-16 9v34l16 9V24Z" fill="#64E7D6" />
      <path d="m39 40 11 6 11-6v9l-11 6-11-6v-9Z" fill="#C1FFF6" />
      <path d="m39 60 11-6 11 6v-8l-11-6-11 6v8Z" fill="#64E7D6" />
      <path d="m50 46 11-6v9l-11 6v-9Z" fill="#A2F7E9" opacity=".82" />
      <path d="M50 46v9" stroke="#E9FFFB" strokeWidth="1.6" strokeLinecap="round" opacity=".9" />
    </svg>
  );
}
