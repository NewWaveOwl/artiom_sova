const questions = [
  ['Overall experience', 'How was your overall experience?'],
  ['Quality', 'How was the quality of your trip?'],
  ['How interesting', 'How interesting was your trip?'],
  ['Fun', 'How much fun did you have?'],
];
const ratings = [
  'Choose a rating',
  'Poor',
  'Fair',
  'Okay',
  'Good',
  'Excellent',
];
// Portfolio practice only. Review data stays inside the preview.
export default function TripReview({
  trip: { walk, act, step, setStep, answers, setAnswers },
}) {
  const rating = answers[step] || 0;
  const last = step === questions.length - 1;
  return (
    <div className="trip-review">
      <button aria-label="Skip review" onClick={() => act('plan')}>
        ×
      </button>
      <strong>Rate your trip</strong>
      <span>{walk.name}</span>
      <b>
        Question {step + 1} of {questions.length}
      </b>
      <div className="review-track">
        {questions.map(([title], i) => (
          <i key={title} className={i <= step ? 'filled' : ''} />
        ))}
      </div>
      <div className="review-stars">
        <strong>{questions[step][0]}</strong>
        <span>{questions[step][1]}</span>
        <small>{step === 0 ? 'Required' : 'Optional'}</small>
        <div>
          {ratings.slice(1).map((text, i) => (
            <button
              key={text}
              aria-label={text}
              aria-pressed={rating === i + 1}
              onClick={() => setAnswers({ ...answers, [step]: i + 1 })}
            >
              {i < rating ? '★' : '☆'}
            </button>
          ))}
        </div>
        <b>{ratings[rating]}</b>
      </div>
      <span>Practice review · Nothing is saved or sent.</span>
      <div className="trip-buttons">
        {step > 0 && (
          <button onClick={() => setStep(step - 1)}>Previous</button>
        )}
        <button
          className="trip-primary"
          disabled={!step && !rating}
          onClick={() => (last ? act('plan') : setStep(step + 1))}
        >
          {last ? 'Finish preview' : 'Next'}
        </button>
      </div>
    </div>
  );
}
