type Props = { className?: string };
export default function HariramBrandMark({ className = "" }: Props) {
  return <svg aria-hidden="true" focusable="false" data-testid="hariram-brand-mark" className={"hariram-brand-emblem " + className} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M50 7 88 29v42L50 93 12 71V29L50 7Z" fill="#53DECF" />
    <path d="M50 14 82 32v36L50 86 18 68V32L50 14Z" fill="#142631" />
    <path d="m30 25 10 5.5v39L30 75V25Z" fill="#C1FFF6" />
    <path d="m60 30 10-5v50l-10-5V30Z" fill="#64E7D6" />
    <path d="m39 43 11 4v6l-11 4V43Z" fill="#C1FFF6" />
    <path d="m50 47 11-4v14l-11-4v-6Z" fill="#64E7D6" />
    <path d="M50 47v6" stroke="#E9FFFB" strokeWidth="1.5" strokeLinecap="round" opacity=".8" />
  </svg>;
}
