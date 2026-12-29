import React from 'react';
import IndianKanoonBadge from '../../components/IndianKanoonBadge';
import KickerRosette from '../../components/KickerRosette';

export const metadata = {
  title: 'About Take by Pleadings — Indian law, made clear.',
  description:
    'Take by Pleadings (pleadings.in) turns real Indian court judgments into plain-language explanations, so you can understand what the law says, and why, in minutes.',
  alternates: {
    canonical: 'https://www.pleadings.in/about',
  },
};

export default function AboutPage() {
  return (
    <div className="wrap pg">
      <div className="kick">
        <KickerRosette />
        <span>About Take by Pleadings</span>
        <KickerRosette />
      </div>
      <h1>Indian law, made clear.</h1>
      <p className="lead">
        The law shapes ordinary life. Yet most people never get to read it in words they can follow.
      </p>

      <div className="about">
        <p>
          Judgments run to hundreds of pages. Headlines run to two lines. The truth sits somewhere between, and that is where we work.
        </p>
        <p>
          <strong>Take by Pleadings</strong> (an initiative by <strong>Pleadings</strong>) reads the full judgment, keeps to what the court actually said, and explains it simply. Every explanation links to the original, so you never have to take our word for it.
        </p>
        <p>
          Today, that means clear case explanations. Next, it means simple tools that help people understand and handle legal problems.
        </p>

        <h2>Our principles</h2>
        <p>• <strong>Only what the judgment says.</strong> No guesses, no opinions added.</p>
        <p>• <strong>Plain words, always.</strong> If a school student can&apos;t follow it, we rewrite it.</p>
        <p>• <strong>The source, every time.</strong> Every case links to the original judgment.</p>
        <p>• <strong>Explanation, not advice.</strong> We help you understand. For your own situation, speak to a lawyer.</p>

        <h2>Data Sources &amp; Attribution</h2>
        <p>
          When you search for a judgment that is not yet in our curated library, Take by Pleadings retrieves the official text on demand from the Indian Kanoon archive and reformats it into our plain-language structure for easier reading.
        </p>
        <div style={{ margin: '14px 0 22px' }}>
          <IndianKanoonBadge label="Archive search & full-text judgment retrieval powered by" />
        </div>

        <div className="note">
          Have feedback on a case, or a landmark judgment you want covered? Contact the Take by Pleadings Legal Team or contribute a case.
        </div>
      </div>
    </div>
  );
}
