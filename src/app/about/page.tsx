import Link from "next/link";
import styles from "./page.module.css";

export default function About() {
    return (
        <main className={styles.main}>
            <div className={styles.header}>
                <h1 className={styles.title}>
                    About <span className="gradient-text">Us</span>
                </h1>
                <p style={{ color: "#888" }}>
                    Learn more about our mission and vision.
                </p>
            </div>

            <div className={styles.content}>
                <section className={`${styles.section} glass-panel`}>
                    <h2>Our Mission</h2>
                    <p>
                        We are dedicated to building the next generation of web
                        applications using cutting-edge technologies. Our goal
                        is to provide developers with the tools they need to
                        create stunning, high-performance user experiences.
                    </p>
                </section>

                <section className={`${styles.section} glass-panel`}>
                    <h2>The Technology</h2>
                    <p>
                        Built on top of Next.js, our platform leverages the
                        power of React Server Components, static site
                        generation, and edge computing to deliver content at
                        lightning speeds.
                    </p>
                    <p>
                        We believe in the power of open source and
                        community-driven development.
                    </p>
                </section>

                <div style={{ textAlign: "center" }}>
                    <Link href="/" className={styles.backLink}>
                        &larr; Back to Home
                    </Link>
                </div>
            </div>
        </main>
    );
}
