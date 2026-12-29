
import os
import stat
import shutil
import tempfile
import uuid
import zipfile

from pathlib import Path, PurePosixPath

from django.conf import settings


MAX_FILES = 5000
MAX_TOTAL_SIZE = 500 * 1024 * 1024
MAX_FILE_SIZE = 100 * 1024 * 1024


def extract_repository_zip(repository):

    if not repository.zip_file:
        raise ValueError("No ZIP file uploaded for this repository.")

    zip_path = repository.zip_file.path

    if not zipfile.is_zipfile(zip_path):
        raise ValueError("Uploaded file is not a valid ZIP archive.")

    extract_parent = (
        Path(settings.MEDIA_ROOT) / "extracted"
    )

    extract_parent.mkdir(parents=True, exist_ok=True)

    extract_root = (
        extract_parent / f"repository_{repository.id}"
    )

    # Always extract into a new temporary directory.
    temp_root = Path(
        tempfile.mkdtemp(
            prefix=f".repository_{repository.id}_",
            dir=str(extract_parent)
        )
    )

    backup_root = extract_parent / (
        f".repository_{repository.id}_backup_{uuid.uuid4().hex}"
    )

    total_size = 0
    extracted_files = set()

    try:

        with zipfile.ZipFile(zip_path, "r") as archive:

            entries = archive.infolist()

            if len(entries) > MAX_FILES:
                raise ValueError(
                    "ZIP contains too many files."
                )

            for info in entries:

                normalized_name = info.filename.replace("\\", "/")

                relative_path = PurePosixPath(normalized_name)

                if (
                    not normalized_name
                    or normalized_name.startswith("/")
                    or ".." in relative_path.parts
                    or any(
                        part.endswith(":")
                        for part in relative_path.parts
                    )
                    or "\x00" in normalized_name
                ):
                    raise ValueError(
                        "ZIP contains an unsafe file path."
                    )

                if info.is_dir():
                    continue

                file_mode = info.external_attr >> 16

                if stat.S_ISLNK(file_mode):
                    raise ValueError(
                        "ZIP contains a symbolic link."
                    )

                # Windows paths are case-insensitive.
                normalized_key = str(relative_path).casefold()

                if normalized_key in extracted_files:
                    raise ValueError(
                        f"ZIP contains a duplicate file: {normalized_name}"
                    )

                extracted_files.add(normalized_key)

                if info.file_size > MAX_FILE_SIZE:
                    raise ValueError(
                        "A file exceeds the 100 MB limit."
                    )

                total_size += info.file_size

                if total_size > MAX_TOTAL_SIZE:
                    raise ValueError(
                        "Extracted ZIP size exceeds 500 MB."
                    )

                destination = temp_root.joinpath(
                    *relative_path.parts
                )

                if not destination.resolve().is_relative_to(
                    temp_root.resolve()
                ):
                    raise ValueError(
                        "Unsafe extraction path detected."
                    )

                destination.parent.mkdir(
                    parents=True,
                    exist_ok=True
                )

                with archive.open(info, "r") as source:

                    with destination.open("xb") as target:

                        written = 0

                        while True:

                            chunk = source.read(1024 * 1024)

                            if not chunk:
                                break

                            written += len(chunk)

                            if written > MAX_FILE_SIZE:
                                raise ValueError(
                                    "Extracted file exceeds size limit."
                                )

                            target.write(chunk)

        # Extraction succeeded. Replace the previous folder.
        if extract_root.exists():

            extract_root.rename(backup_root)

        try:

            os.replace(
                str(temp_root),
                str(extract_root)
            )

        except Exception:

            # Restore the previous extraction if replacement fails.
            if backup_root.exists():

                if extract_root.exists():
                    shutil.rmtree(extract_root)

                backup_root.rename(extract_root)

            raise

        # Remove old extraction after successful replacement.
        if backup_root.exists():
            shutil.rmtree(backup_root)

        return extract_root

    except Exception:

        if temp_root.exists():
            shutil.rmtree(temp_root, ignore_errors=True)

        if backup_root.exists() and not extract_root.exists():
            backup_root.rename(extract_root)

        raise
