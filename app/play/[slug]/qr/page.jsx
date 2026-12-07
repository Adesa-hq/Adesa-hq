import Link from "next/link";
import Image from "next/image";
import "./qr.css";
export const metadata = {
  title: "Event QR Code | ADESA Play, Connect & Win",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export default async function EventQrPage({ params }) {
  const { slug } = await params;
  const query = new URLSearchParams({ event: slug });
  return (
    <main className="event-qr-page">
      <section className="event-qr-card">
        <p className="event-qr-brand">ADESA</p>
        <p className="event-qr-eyebrow">ENERGY · MEDIA · SOLUTIONS</p>
        <h1>Play, Connect &amp; Win!</h1>
        <p>Scan to register, choose your game and discover your reward.</p>
        <div className="event-qr-image">
          <Image
            unoptimized
            src={`/api/campaign/qr?${query}&inline=1`}
            width="342"
            height="342"
            alt="Scan this QR code to open the ADESA event registration page"
          />
        </div>
        <div className="event-qr-actions">
          <Link href={`/play/${slug}`}>Open campaign</Link>
          <a href={`/api/campaign/qr?${query}`}>Download QR code</a>
        </div>
        <p className="event-qr-note">
          For phone scanning at the event, this QR must point to the published
          campaign URL. A localhost demo address works only on the computer
          running the demo.
        </p>
      </section>
    </main>
  );
}
