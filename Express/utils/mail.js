require('dotenv').config();

const nodemailer =  require('nodemailer');

//Create a reusable transporter object
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: process.env.SMTP_SECURE === 'true', // true for port 465, false for 587
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

//Send the email
async function sendEmail(recipientEmail, subject, htmlContent) {
  try {
    const info = await transporter.sendMail({
      from: '"Mir Rashid" <mirrashidmir009@gmail.com>',
      to: recipientEmail,
      subject: subject,
      text: 'Plain text fallback body',
      html: htmlContent,
    });

    console.log('Message sent: %s', info.messageId);
    return info;
  } catch (error) {
    console.error('Error sending email:', error);
  }
}

module.exports = sendEmail;

//sendEmail('recipient@example.com', 'Hello from Node.js', '<b>Hello!</b> This is an HTML email.');