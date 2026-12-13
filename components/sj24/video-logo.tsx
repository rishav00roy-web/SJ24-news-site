/** The SJ24 logo in the corner of a video, like a TV channel's. Clicks pass through to the player. */
export function VideoLogo() {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- small static brand mark
    <img
      className="sj-video-logo"
      src="/brand/sj24-logo-144.webp"
      srcSet="/brand/sj24-logo-144.webp 1x, /brand/sj24-logo-216.webp 2x"
      alt=""
      aria-hidden="true"
      width={515}
      height={144}
      draggable={false}
    />
  );
}
