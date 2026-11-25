import re


SKILL_CATEGORIES = {
    "programming_languages": [
        "Python",
        "JavaScript",
        "TypeScript",
        "Java",
        "C",
        "C++",
        "C#",
        "PHP",
        "Ruby",
        "Go",
        "Rust",
        "Kotlin",
        "Swift",
        "SQL",
    ],
    "frameworks_and_libraries": [
        "React",
        "Next.js",
        "Node.js",
        "Express.js",
        "Django",
        "Flask",
        "FastAPI",
        "Spring Boot",
        "Angular",
        "Vue.js",
        "Tailwind CSS",
        "Bootstrap",
        "Material UI",
        "REST API",
        "GraphQL",
        "Pandas",
        "NumPy",
        "scikit-learn",
        "TensorFlow",
        "PyTorch",
        "OpenCV",
    ],
    "databases": [
        "PostgreSQL",
        "MySQL",
        "SQLite",
        "MongoDB",
        "Redis",
        "Oracle",
        "Microsoft SQL Server",
    ],
    "tools_and_platforms": [
        "Git",
        "GitHub",
        "Docker",
        "Kubernetes",
        "AWS",
        "Azure",
        "Google Cloud",
        "Power BI",
        "Tableau",
        "Excel",
        "Linux",
        "Jira",
        "Figma",
        "Jenkins",
        "GitHub Actions",
    ],
    "concepts": [
        "Machine Learning",
        "Deep Learning",
        "Artificial Intelligence",
        "Natural Language Processing",
        "Computer Vision",
        "Data Analysis",
        "Data Visualization",
        "Data Structures",
        "Algorithms",
        "Object-Oriented Programming",
        "OOP",
        "REST",
        "API Development",
        "Agile",
        "Scrum",
        "CI/CD",
        "Microservices",
    ],
}

SKILL_LEARNING_GUIDANCE = {
    "Python": {
        "priority": "High",
        "focus": "Practice Python fundamentals, functions, OOP, and problem-solving.",
    },
    "JavaScript": {
        "priority": "High",
        "focus": "Learn ES6+, asynchronous programming, DOM manipulation, and APIs.",
    },
    "TypeScript": {
        "priority": "Medium",
        "focus": "Practice types, interfaces, generics, and TypeScript with React.",
    },
    "React": {
        "priority": "High",
        "focus": "Build components and practice hooks, state management, and API integration.",
    },
    "Next.js": {
        "priority": "High",
        "focus": "Practice routing, server components, data fetching, and API integration.",
    },
    "Django": {
        "priority": "High",
        "focus": "Build projects using models, views, authentication, and Django REST Framework.",
    },
    "Node.js": {
        "priority": "Medium",
        "focus": "Build backend APIs and practice asynchronous programming and Express.js.",
    },
    "PostgreSQL": {
        "priority": "High",
        "focus": "Practice SQL queries, joins, relationships, indexing, and database design.",
    },
    "MySQL": {
        "priority": "Medium",
        "focus": "Practice SQL queries, joins, constraints, and relational database design.",
    },
    "Git": {
        "priority": "High",
        "focus": "Practice commits, branches, merging, pull requests, and conflict resolution.",
    },
    "GitHub": {
        "priority": "Medium",
        "focus": "Practice repository management, pull requests, issues, and collaboration.",
    },
    "Docker": {
        "priority": "Medium",
        "focus": "Learn containers, Dockerfiles, images, volumes, and Docker Compose.",
    },
    "SQL": {
        "priority": "High",
        "focus": "Practice SELECT queries, joins, aggregations, subqueries, and data filtering.",
    },
    "Machine Learning": {
        "priority": "High",
        "focus": "Study supervised learning, model evaluation, and practical ML projects.",
    },
    "REST API": {
        "priority": "Medium",
        "focus": "Practice HTTP methods, status codes, authentication, and API development.",
    },
}
CATEGORY_LEARNING_GUIDANCE = {
    "programming_languages": {
        "priority": "High",
        "focus": "Strengthen core syntax, data types, control flow, functions, OOP, and problem-solving through small projects.",
    },
    "frameworks_and_libraries": {
        "priority": "High",
        "focus": "Build a small practical application and practice core features, reusable components, integrations, and testing.",
    },
    "databases": {
        "priority": "Medium",
        "focus": "Practice schema design, CRUD operations, relationships, joins, indexing, and query optimization.",
    },
    "tools_and_platforms": {
        "priority": "Medium",
        "focus": "Use the tool in a practical workflow and practice its core commands, configuration, and collaboration features.",
    },
    "concepts": {
        "priority": "Medium",
        "focus": "Study the core principles, then apply them in a small example or project.",
    },
}


def get_skill_recommendations(missing_skills):
    skill_categories = {
        skill.lower(): category
        for category, skills in SKILL_CATEGORIES.items()
        for skill in skills
    }

    recommendations = []

    for skill in missing_skills:
        category = skill_categories.get(skill.lower())

        if not category:
            continue

        guidance = SKILL_LEARNING_GUIDANCE.get(
            skill,
            CATEGORY_LEARNING_GUIDANCE[category],
        )

        recommendations.append({
            "skill": skill,
            "category": category,
            "priority": guidance["priority"],
            "learning_focus": guidance["focus"],
        })

    return recommendations
def extract_keywords(text):
    """
    Extract known technical keywords from a job description.

    Matching is case-insensitive and only returns terms
    that are actually present in the supplied text.
    """

    extracted = {}

    for category, skills in SKILL_CATEGORIES.items():
        matches = []

        for skill in skills:
            pattern = rf"(?<!\w){re.escape(skill)}(?!\w)"

            if re.search(pattern, text, flags=re.IGNORECASE):
                matches.append(skill)

        extracted[category] = matches

    keywords = [
        skill
        for category_skills in extracted.values()
        for skill in category_skills
    ]

    return {
        "keywords": keywords,
        "categories": extracted,
        "total_keywords": len(keywords),
    }
