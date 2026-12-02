FROM public.ecr.aws/lambda/python:3.12

# Copy and install Python dependencies
COPY requirements.txt ${LAMBDA_TASK_ROOT}/requirements.txt

RUN pip install --no-cache-dir \
    -r ${LAMBDA_TASK_ROOT}/requirements.txt \
    --target ${LAMBDA_TASK_ROOT}

# Copy worker source files
COPY app.py ${LAMBDA_TASK_ROOT}/
COPY pdf_generator.py ${LAMBDA_TASK_ROOT}/

# Lambda entry point
CMD ["app.handler"]