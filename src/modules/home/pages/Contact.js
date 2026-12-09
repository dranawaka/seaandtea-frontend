import React, { useState } from 'react';
import { Mail, MessageCircle, Clock, Send, CheckCircle, AlertCircle } from 'lucide-react';
import { FEATURE_TOURS_ENABLED } from '../../../shared/config/features';
import { submitContactMessage } from '../../../shared/config/api';
import { CONTACT_LIMITS, validateContactFields } from '../../../shared/utils/contactText';

const Contact = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleChange = (e) => {
    setError('');
    setFieldErrors((current) => ({ ...current, [e.target.name]: '' }));
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitted(false);

    const payload = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      subject: formData.subject.trim(),
      message: formData.message.trim()
    };
    const problems = validateContactFields(payload);
    if (Object.keys(problems).length > 0) {
      setFieldErrors(problems);
      setError(Object.values(problems)[0]);
      return;
    }
    setFieldErrors({});

    setIsSubmitting(true);
    try {
      await submitContactMessage(payload);
      setIsSubmitted(true);
      setFormData({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      const unreachable = !err.status && (err.message === 'Failed to fetch' || err.message === 'The request timed out');
      setError(unreachable || !err.message
        ? 'We could not send your message. Please email dushanchami@outlook.com.'
        : err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const contactInfo = [
    {
      icon: <Mail className="h-6 w-6 text-primary-600" />,
      title: 'Email Us',
      details: ['dushanchami@outlook.com'],
      description: 'We typically respond within 24 hours'
    },
    {
      icon: <MessageCircle className="h-6 w-6 text-primary-600" />,
      title: 'WhatsApp',
      details: [{ label: '+357 96 816803', href: 'https://wa.me/35796816803' }],
      description: 'Message us on WhatsApp'
    },
    {
      icon: <Clock className="h-6 w-6 text-primary-600" />,
      title: 'Business Hours',
      details: ['Monday-Friday: 9AM-6PM', 'Saturday: 10AM-4PM'],
      description: 'Sunday: Closed'
    }
  ];

  const faqs = [
    {
      question: 'How do I book a tour with a local guide?',
      answer: 'Browse our available tours, select your preferred dates, and complete the booking process. Our team will connect you with your local guide and provide all necessary details.'
    },
    {
      question: 'Are the guides verified and safe?',
      answer: 'Yes, all our guides undergo thorough background checks, verification processes, and are certified professionals. Your safety is our top priority.'
    },
    {
      question: 'What happens if I need to cancel my booking?',
      answer: 'We offer flexible cancellation policies. Most tours can be cancelled up to 48 hours before departure for a full refund. Check individual tour details for specific policies.'
    },
    {
      question: 'Can I customize a tour to my preferences?',
      answer: 'Absolutely! Many of our guides offer customizable experiences. Contact us with your specific requirements and we\'ll help you create the perfect itinerary.'
    }
  ];

  return (
    <div className="min-h-screen bg-sand">
      <section className="border-b border-primary-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-accent-700 mb-3">Contact</p>
          <h1 className="font-display text-4xl md:text-5xl font-medium text-primary-900 mb-4">
            Get in touch
          </h1>
          <p className="text-lg text-ink/70 max-w-2xl mx-auto">
            Have questions about a guide, a tour, or an order? We are here to help.
          </p>
        </div>
      </section>

      {/* Contact Form & Info */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12">
            {/* Contact Form */}
            <div className="bg-white rounded-xl shadow-lg p-8">
              <h2 className="text-3xl font-bold text-gray-900 mb-6">
                Send us a Message
              </h2>
              
              {isSubmitted && (
                <div className="mb-6 p-4 bg-primary-50 border border-primary-200 rounded-lg flex items-center" role="status">
                  <CheckCircle className="h-5 w-5 text-primary-600 mr-2" />
                  <span className="text-primary-800">Thank you. Your message is with us, and we will reply by email.</span>
                </div>
              )}

              {error && (
                <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start" role="alert">
                  <AlertCircle className="h-5 w-5 text-red-600 mr-2 mt-0.5 shrink-0" />
                  <span className="text-red-800">{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      required
                      maxLength={CONTACT_LIMITS.name}
                      autoComplete="name"
                      value={formData.name}
                      onChange={handleChange}
                      aria-invalid={Boolean(fieldErrors.name)}
                      aria-describedby={fieldErrors.name ? 'name-error' : undefined}
                      className="input-field"
                      placeholder="Your full name"
                    />
                    {fieldErrors.name && <p id="name-error" className="mt-1 text-sm text-red-700">{fieldErrors.name}</p>}
                  </div>
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      required
                      maxLength={CONTACT_LIMITS.email}
                      autoComplete="email"
                      value={formData.email}
                      onChange={handleChange}
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                      className="input-field"
                      placeholder="your.email@example.com"
                    />
                    {fieldErrors.email && <p id="email-error" className="mt-1 text-sm text-red-700">{fieldErrors.email}</p>}
                  </div>
                </div>
                
                <div>
                  <label htmlFor="subject" className="block text-sm font-medium text-gray-700 mb-2">
                    Subject *
                  </label>
                  <input
                    type="text"
                    id="subject"
                    name="subject"
                    required
                    maxLength={CONTACT_LIMITS.subject}
                    value={formData.subject}
                    onChange={handleChange}
                    aria-invalid={Boolean(fieldErrors.subject)}
                    aria-describedby={fieldErrors.subject ? 'subject-error' : undefined}
                    className="input-field"
                    placeholder="What can we help you with?"
                  />
                  {fieldErrors.subject && <p id="subject-error" className="mt-1 text-sm text-red-700">{fieldErrors.subject}</p>}
                </div>
                
                <div>
                  <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-2">
                    Message *
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    required
                    rows={6}
                    maxLength={CONTACT_LIMITS.message}
                    value={formData.message}
                    onChange={handleChange}
                    aria-invalid={Boolean(fieldErrors.message)}
                    aria-describedby={fieldErrors.message ? 'message-error' : undefined}
                    className="input-field"
                    placeholder="Tell us more about your inquiry..."
                  />
                  {fieldErrors.message && <p id="message-error" className="mt-1 text-sm text-red-700">{fieldErrors.message}</p>}
                </div>
                
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="btn-primary w-full flex items-center justify-center py-3 text-lg disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="h-5 w-5 mr-2" />
                      Send Message
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Contact Information */}
            <div className="space-y-8">
              <div>
                <h2 className="text-3xl font-bold text-gray-900 mb-6">
                  Contact Information
                </h2>
                <p className="text-lg text-gray-600 mb-8">
                  We're here to help you plan the perfect adventure. Reach out to us through any of these channels.
                </p>
              </div>
              
              <div className="space-y-6">
                {contactInfo.map((info, index) => (
                  <div key={index} className="flex items-start space-x-4">
                    <div className="flex-shrink-0 mt-1">
                      {info.icon}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-2">
                        {info.title}
                      </h3>
                      {info.details.map((detail, detailIndex) => {
                        const label = typeof detail === 'string' ? detail : detail.label;
                        const href = typeof detail === 'string' ? null : detail.href;
                        return href ? (
                          <a
                            key={detailIndex}
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block text-gray-600 mb-1 hover:text-primary-700"
                          >
                            {label}
                          </a>
                        ) : (
                          <p key={detailIndex} className="text-gray-600 mb-1">
                            {label}
                          </p>
                        );
                      })}
                      <p className="text-sm text-gray-500 mt-2">
                        {info.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Frequently Asked Questions
            </h2>
            <p className="text-xl text-gray-600">
              Find answers to common questions about our services
            </p>
          </div>
          
          <div className="space-y-8">
            {faqs.map((faq, index) => (
              <div key={index} className="bg-gray-50 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">
                  {faq.question}
                </h3>
                <p className="text-gray-600">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-primary-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="font-display text-3xl md:text-4xl font-medium mb-4">
            Ready to start your trip?
          </h2>
          <p className="text-lg text-primary-100 mb-8 max-w-2xl mx-auto">
            Browse experiences or find a local guide and arrange the day together.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {FEATURE_TOURS_ENABLED && (
              <a href="/tours" className="inline-flex items-center justify-center rounded-full bg-accent-400 hover:bg-accent-500 text-primary-900 font-semibold text-lg px-8 py-3">
                Browse tours
              </a>
            )}
            <a href="/guides" className="inline-flex items-center justify-center rounded-full border border-white text-white hover:bg-white hover:text-primary-900 font-semibold py-3 px-8 text-lg">
              Find guides
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Contact;

