
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APIClient, APITestCase
from .models import JobApplication
from .keyword_extractor import get_skill_recommendations


User = get_user_model()


class JobApplicationAPITests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="test_user",
            password="TestPass123!",
        )
        self.other_user = User.objects.create_user(
            username="other_user",
            password="TestPass123!",
        )
        self.url = "/api/applications/"

        self.payload = {
            "company_name": "Test Company",
            "job_title": "Software Engineer",
            "status": "applied",
        }

    def create_application(self, user=None, **overrides):
        data = {
            "company_name": "Test Company",
            "job_title": "Software Engineer",
            "status": "applied",
        }
        data.update(overrides)

        return JobApplication.objects.create(
            user=user or self.user,
            **data,
        )

    def test_unauthenticated_user_cannot_access_applications(self):
        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_authenticated_user_can_create_application(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.post(
            self.url,
            self.payload,
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )
        self.assertEqual(
            response.data["company_name"],
            "Test Company",
        )

    def test_new_application_is_assigned_to_logged_in_user(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.post(
            self.url,
            self.payload,
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

        application = JobApplication.objects.get(
            id=response.data["id"]
        )
        self.assertEqual(application.user, self.user)

    def test_user_can_only_see_own_applications(self):
        self.create_application(
            user=self.user,
            company_name="My Company",
        )
        self.create_application(
            user=self.other_user,
            company_name="Other Company",
            status="interview",
        )

        self.client.force_authenticate(user=self.user)

        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )
        self.assertEqual(len(response.data), 1)
        self.assertEqual(
            response.data[0]["company_name"],
            "My Company",
        )

    def test_authenticated_user_can_list_own_applications(self):
        self.create_application(
            company_name="Company One",
            job_title="Python Developer",
        )
        self.create_application(
            company_name="Company Two",
            job_title="Backend Developer",
            status="interview",
        )

        self.client.force_authenticate(user=self.user)

        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )
        self.assertEqual(len(response.data), 2)
        self.assertEqual(
            {item["company_name"] for item in response.data},
            {"Company One", "Company Two"},
        )

    def test_authenticated_user_can_retrieve_application(self):
        application = self.create_application()
        self.client.force_authenticate(user=self.user)

        response = self.client.get(
            f"{self.url}{application.id}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )
        self.assertEqual(
            response.data["company_name"],
            "Test Company",
        )

    def test_unauthenticated_user_cannot_retrieve_application(self):
        application = self.create_application()

        response = self.client.get(
            f"{self.url}{application.id}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_authenticated_user_can_update_application(self):
        application = self.create_application()
        self.client.force_authenticate(user=self.user)

        response = self.client.patch(
            f"{self.url}{application.id}/",
            {"status": "interview"},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        application.refresh_from_db()
        self.assertEqual(application.status, "interview")

    def test_authenticated_user_can_delete_application(self):
        application = self.create_application()
        self.client.force_authenticate(user=self.user)

        response = self.client.delete(
            f"{self.url}{application.id}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_204_NO_CONTENT,
        )
        self.assertFalse(
            JobApplication.objects.filter(id=application.id).exists()
        )

    def test_user_cannot_retrieve_another_users_application(self):
        application = self.create_application(user=self.other_user)
        self.client.force_authenticate(user=self.user)

        response = self.client.get(
            f"{self.url}{application.id}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND,
        )

    def test_user_cannot_update_another_users_application(self):
        application = self.create_application(user=self.other_user)
        self.client.force_authenticate(user=self.user)

        response = self.client.patch(
            f"{self.url}{application.id}/",
            {"status": "rejected"},
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND,
        )

        application.refresh_from_db()
        self.assertEqual(application.status, "applied")

    def test_user_cannot_delete_another_users_application(self):
        application = self.create_application(user=self.other_user)
        self.client.force_authenticate(user=self.user)

        response = self.client.delete(
            f"{self.url}{application.id}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND,
        )
        self.assertTrue(
            JobApplication.objects.filter(id=application.id).exists()
        )

class LoginAPITests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="login_user",
            password="TestPass123!",
        )
        self.url = "/api/auth/login/"

    def test_login_with_valid_credentials_creates_session(self):
        response = self.client.post(
            self.url,
            {
                "username": "login_user",
                "password": "TestPass123!",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["username"], "login_user")
        self.assertIn("_auth_user_id", self.client.session)

    def test_login_with_invalid_password_fails(self):
        response = self.client.post(
            self.url,
            {
                "username": "login_user",
                "password": "WrongPassword!",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data["detail"],
            "Invalid username or password.",
        )

    def test_login_without_credentials_fails(self):
        response = self.client.post(
            self.url,
            {},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_session_login_allows_access_to_applications(self):
        response = self.client.post(
            self.url,
            {
                "username": "login_user",
                "password": "TestPass123!",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        applications_response = self.client.get("/api/applications/")

        self.assertEqual(
            applications_response.status_code,
            status.HTTP_200_OK,
        )


class LogoutAPITests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="logout_user",
            password="TestPass123!",
        )
        self.login_url = "/api/auth/login/"
        self.logout_url = "/api/auth/logout/"
        self.applications_url = "/api/applications/"

    def test_authenticated_user_can_logout(self):
        self.client.force_login(self.user)

        response = self.client.post(self.logout_url, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.data["detail"],
            "Logout successful.",
        )
        self.assertNotIn("_auth_user_id", self.client.session)

    def test_unauthenticated_user_cannot_logout(self):
        response = self.client.post(self.logout_url, format="json")

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_logged_out_user_cannot_access_applications(self):
        self.client.force_login(self.user)

        logout_response = self.client.post(
            self.logout_url,
            format="json",
        )

        self.assertEqual(
            logout_response.status_code,
            status.HTTP_200_OK,
        )

        applications_response = self.client.get(self.applications_url)

        self.assertEqual(
            applications_response.status_code,
            status.HTTP_403_FORBIDDEN,
        )


class CSRFProtectionTests(APITestCase):
    def setUp(self):
        self.client = APIClient(enforce_csrf_checks=True)
        self.user = User.objects.create_user(
            username="csrf_user",
            password="TestPass123!",
        )
        self.csrf_url = "/api/auth/csrf/"
        self.login_url = "/api/auth/login/"

    def test_csrf_endpoint_returns_token_and_cookie(self):
        response = self.client.get(self.csrf_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("csrfToken", response.data)
        self.assertIn("csrftoken", response.cookies)

    def test_login_without_csrf_token_is_rejected(self):
        response = self.client.post(
            self.login_url,
            {
                "username": "csrf_user",
                "password": "TestPass123!",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_login_with_valid_csrf_token_succeeds(self):
        csrf_response = self.client.get(self.csrf_url)
        csrf_token = csrf_response.data["csrfToken"]

        response = self.client.post(
            self.login_url,
            {
                "username": "csrf_user",
                "password": "TestPass123!",
            },
            format="json",
            HTTP_X_CSRFTOKEN=csrf_token,
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["username"], "csrf_user")
        self.assertIn("_auth_user_id", self.client.session)

class JobDescriptionKeywordExtractionTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="keywordtester",
            password="testpass123",
        )
        self.url = "/api/keywords/extract/"

    def test_unauthenticated_user_cannot_extract_keywords(self):
        response = self.client.post(
            self.url,
            {"description": "Python and Django developer"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_authenticated_user_can_extract_keywords(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.post(
            self.url,
            {
                "description": (
                    "We need a Python developer with Django, "
                    "PostgreSQL, Git and React experience."
                )
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("Python", response.data["keywords"])
        self.assertIn("Django", response.data["keywords"])
        self.assertIn("PostgreSQL", response.data["keywords"])
        self.assertEqual(
            response.data["total_keywords"],
            len(response.data["keywords"]),
        )

    def test_empty_description_returns_bad_request(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.post(
            self.url,
            {"description": "   "},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_non_string_description_returns_bad_request(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.post(
            self.url,
            {"description": 123},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_description_over_limit_returns_bad_request(self):
        self.client.force_authenticate(user=self.user)

        response = self.client.post(
            self.url,
            {"description": "A" * 20001},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class SkillMatchingTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="skillmatcher",
            password="testpass123",
        )
        self.url = "/api/keywords/match/"

    def test_unauthenticated_user_cannot_match_skills(self):
        response = self.client.post(
            self.url,
            {
                "description": "Python Django PostgreSQL Git",
                "skills": "Python Django React",
            },
            format="json",
        )
        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_authenticated_user_can_match_skills(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post(
            self.url,
            {
                "description": "Python Django PostgreSQL Git",
                "skills": "Python Django React",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.data["matched_skills"],
            ["Python", "Django"],
        )
        self.assertEqual(
            response.data["missing_skills"],
            ["PostgreSQL", "Git"],
        )
        self.assertEqual(response.data["match_percentage"], 50.0)

        self.assertEqual(
            len(response.data["recommendations"]),
            2,
        )
        self.assertEqual(
            response.data["recommendations"][0]["skill"],
            "PostgreSQL",
        )
        self.assertEqual(
            response.data["recommendations"][1]["skill"],
            "Git",
        )
        self.assertTrue(
            response.data["recommendations"][0]["learning_focus"]
        )

    def test_empty_skills_returns_bad_request(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post(
            self.url,
            {
                "description": "Python Django",
                "skills": "   ",
            },
            format="json",
        )
        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_empty_description_returns_bad_request(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post(
            self.url,
            {
                "description": "   ",
                "skills": "Python Django",
            },
            format="json",
        )
        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_no_recognized_required_skills_returns_zero_percentage(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post(
            self.url,
            {
                "description": "Excellent communication and teamwork",
                "skills": "Python Django",
            },
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["match_percentage"], 0.0)
        self.assertEqual(response.data["recommendations"], [])


class SkillRecommendationTests(APITestCase):

    def test_generates_recommendations_for_missing_skills(self):
        recommendations = get_skill_recommendations(
            ["PostgreSQL", "Git"]
        )

        self.assertEqual(len(recommendations), 2)

        self.assertEqual(
            recommendations[0]["skill"],
            "PostgreSQL",
        )
        self.assertEqual(
            recommendations[0]["category"],
            "databases",
        )
        self.assertEqual(
            recommendations[0]["priority"],
            "High",
        )

        self.assertEqual(
            recommendations[1]["skill"],
            "Git",
        )
        self.assertEqual(
            recommendations[1]["category"],
            "tools_and_platforms",
        )
        self.assertEqual(
            recommendations[1]["priority"],
            "High",
        )

    def test_uses_category_guidance_for_other_known_skills(self):
        recommendations = get_skill_recommendations(
            ["MongoDB"]
        )

        self.assertEqual(len(recommendations), 1)
        self.assertEqual(
            recommendations[0]["priority"],
            "Medium",
        )
        self.assertTrue(
            recommendations[0]["learning_focus"]
        )

    def test_returns_empty_list_when_no_skills_are_missing(self):
        recommendations = get_skill_recommendations([])

        self.assertEqual(recommendations, [])

    def test_ignores_unknown_skills(self):
        recommendations = get_skill_recommendations(
            ["UnknownSkill"]
        )

        self.assertEqual(recommendations, [])