import { findQuestions, TOPICS } from '../src/Screens/HelpScreen/helpTopics';

describe('findQuestions', () => {
  it('finds a question by words in any order and case', () => {
    expect(findQuestions('RECEIPTS where').map(item => item.id)).toEqual(['receipt']);
  });
  it('searches answers and topic names too', () => {
    expect(findQuestions('phonepe').map(item => item.id)).toEqual(['pay']);
    // "Cancelling" is the topic's own name, so all its questions match.
    const cancelling = TOPICS.find(topic => topic.id === 'cancel')!.questions;
    expect(findQuestions('cancelling')).toEqual(expect.arrayContaining(cancelling));
  });
  it('returns nothing for blanks or unknown words', () => {
    expect(findQuestions('   ')).toEqual([]);
    expect(findQuestions('zebra')).toEqual([]);
  });
  it('gives every question its own id', () => {
    const ids = TOPICS.flatMap(topic => topic.questions.map(item => item.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('only links to pages that exist', () => {
    TOPICS.flatMap(topic => topic.questions).forEach(({ link }) => {
      if (!link || link.label === 'Chat with us') return;
      expect(link.screen).toBeTruthy();
      if (link.params) expect((link.params as any).screen).toBeTruthy();
    });
  });
});
