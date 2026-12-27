from enum import Enum

class OtpState(str, Enum):
    PENDING = "PENDING"    # Sent to user, awaiting input
    VERIFIED = "VERIFIED"  # Successfully validated
    EXPIRED = "EXPIRED"    # Time window exceeded (e.g., > 5 mins) or invalidated by a newer request
    FAILED = "FAILED"      # Maximum failed attempts reached

class OtpStateMachine:
    """
    Explicit state machine for OTP Challenge lifecycles.
    """

    _transitions = {
        OtpState.PENDING: [OtpState.VERIFIED, OtpState.FAILED, OtpState.EXPIRED],
        OtpState.VERIFIED: [], # Terminal state
        OtpState.EXPIRED: [],  # Terminal state
        OtpState.FAILED: []    # Terminal state
    }

    @classmethod
    def can_transition(cls, current_state: OtpState, next_state: OtpState) -> bool:
        if current_state not in cls._transitions:
            return False
        return next_state in cls._transitions[current_state]
