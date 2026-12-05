from app.redact import redact


def test_masks_phone_upi_email_and_card():
    text = "Call +91 98765 43210, pay ramesh@okaxis, mail a@b.com, card 4111 1111 1111 1111"
    out, count = redact(text)
    assert "98765" not in out and "4111" not in out
    assert "[PHONE]" in out and "[UPI_ID]" in out and "[EMAIL]" in out and "[CARD_NUMBER]" in out
    assert count == 4


def test_masks_codes_but_keeps_keyword_and_links():
    out, _ = redact("Your OTP is 4 8 2 9 1 7. Visit http://sbi-kyc.in now")
    assert "OTP is [CODE]" in out
    assert "http://sbi-kyc.in" in out


def test_plain_text_is_untouched():
    text = "Are you coming home for dinner tonight?"
    assert redact(text) == (text, 0)
