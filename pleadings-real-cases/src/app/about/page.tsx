import React from 'react';

export const metadata = {
  title: 'About Pleadings — The case. Clearly told.',
  description: 'Indian court cases explained in plain, natural English.',
};

export default function AboutPage() {
  return (
    <div className="wrap pg">
      <div className="kick">About Pleadings</div>
      <h1>The case. Clearly told.</h1>
      <p className="lead">
        Indian court judgments decide fundamental rights, corporate battles, family inheritances and criminal trials. But they are written in dense legal language, often running hundreds of pages.
      </p>

      <div className="about">
        <p>
          Pleadings was created to make landmark Indian court cases readable and accessible to anyone — law students, advocates, litigants, and curious citizens.
        </p>

        <h2>How we write each case</h2>
        <p>Every case is broken into a predictable, easy-to-read structure:</p>
        <p>• <strong>The case in 60 seconds:</strong> A quick summary of what the case was about and what the court decided.</p>
        <p>• <strong>What happened:</strong> The human story and factual dispute that brought the parties to court.</p>
        <p>• <strong>What did the court decide:</strong> The key legal ruling and reasons given by the judges.</p>
        <p>• <strong>Why it matters:</strong> How the judgment changes Indian law or affects ordinary people.</p>
        <p>• <strong>At a glance:</strong> The essential details — court, date, bench, citation and key laws.</p>

        <h2>Editorial standards</h2>
        <p>
          Cases are curated based on legal importance and real-world impact. While we simplify the language, we work to stay faithful to the judgment text and legal principles. Summaries are for educational purposes and do not constitute legal advice.
        </p>

        <div className="note">
          Have feedback on a case, or a landmark judgment you want covered? Contact our editorial team.
        </div>
      </div>
    </div>
  );
}
