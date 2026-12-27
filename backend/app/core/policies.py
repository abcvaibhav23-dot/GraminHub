from fastapi import HTTPException, status

class AuthorizationError(HTTPException):
    def __init__(self, detail: str = "Not authorized to perform this action"):
        super().__init__(status_code=status.HTTP_403_FORBIDDEN, detail=detail)

class PolicyEngine:
    """
    Centralized authorization policies for GraminHub v2.
    Roles are verified against the database user object, not just the JWT payload.
    """

    @staticmethod
    def is_admin(user) -> bool:
        return user.role == "admin"

    @staticmethod
    def is_active(user) -> bool:
        if getattr(user, "blocked", getattr(user, "is_blocked", False)):
            raise AuthorizationError("Your account has been blocked by the admin.")
        return True

    @classmethod
    def require_admin(cls, user):
        cls.is_active(user)
        if not cls.is_admin(user):
            raise AuthorizationError("Strictly Admin access required.")
        return True

    @classmethod
    def can_manage_supplier_profile(cls, user, supplier_id: int, db=None) -> bool:
        """
        Only the owner of the supplier profile OR an admin can edit it.
        """
        cls.is_active(user)
        if cls.is_admin(user):
            return True

        if user.role != "supplier" or db is None:
            return False

        from app.models.supplier import Supplier

        supplier = db.query(Supplier).filter(Supplier.id == supplier_id).first()
        return bool(supplier and supplier.user_id == user.id)

    @classmethod
    def can_manage_supplier_verification(cls, user) -> bool:
        """
        Only admins can change a supplier's verification state
        (e.g., approve, suspend, reject).
        """
        cls.is_active(user)
        if not cls.is_admin(user):
            raise AuthorizationError("Only administrators can manage supplier verification status.")
        return True

    @classmethod
    def can_create_booking(cls, user) -> bool:
        cls.is_active(user)
        return user.role in ["user", "admin"]
